"""Build the animated GLB from Mint's CC0 tiger. Run with Python, NumPy and SciPy.
python tools/rig_tiger.py path/to/tiger.glb
"""
import json
from pathlib import Path
import struct
import sys

import numpy as np
from scipy.spatial.transform import Rotation, RotationSpline
from scipy.sparse import csr_matrix

raw = Path(sys.argv[1]).read_bytes()
length = struct.unpack_from('<I', raw, 12)[0]
doc = json.loads(raw[20:20+length])
data = bytearray(raw[28+length:])
primitive = doc['meshes'][0]['primitives'][0]
x, y, z = np.frombuffer(data, '<f4', count=doc['accessors'][0]['count']*3).reshape(-1, 3).copy().T
nodes = doc['nodes']
nodes[0].update(name='Bengal', skin=0)
names, origins = [], []


def accessor(values, shape, dtype='<f4'):
    arr = np.array(values, dtype=dtype)
    index = len(doc['accessors'])
    view = len(doc['bufferViews'])
    doc['bufferViews'].append(dict(buffer=0, byteOffset=len(data), byteLength=arr.nbytes))
    data.extend(arr.tobytes())
    entry = dict(bufferView=view, componentType=5126 if dtype=='<f4' else 5123, count=len(arr), type=shape)
    if shape == 'SCALAR':
        entry.update(min=[float(arr.min())], max=[float(arr.max())])
    doc['accessors'].append(entry)
    return index


def bone(name, parent, point):
    origin = np.array(point)
    if parent:
        p = names.index(parent)
        nodes[p+1].setdefault('children', []).append(len(nodes))
        offset = origin - origins[p]
    else:
        doc['scenes'][0]['nodes'].append(len(nodes))
        offset = origin
    names.append(name)
    origins.append(origin)
    nodes.append(dict(name=name, translation=offset.tolist()))


bone('Pelvis', None, (0,.035,-.43))
bone('Spine','Pelvis',(0,.055,-.15))
bone('Chest','Spine',(0,.1,.19))
bone('Neck','Chest',(0,.26,.43))
bone('Head','Neck',(0,.455,.595))
bone('Tail','Pelvis',(0,.19,-.66))
bone('TailMid','Tail',(0,-.1,-.76))
bone('TailEnd','TailMid',(0,-.39,-.8))
for s, side in [(-1,'R'),(1,'L')]:
    bone('Scapula'+side,'Chest',(s*.207,.235,.18))
    bone('Shoulder'+side,'Scapula'+side,(s*.268,.019,.338))
    bone('Elbow'+side,'Shoulder'+side,(s*.268,-.259,.234))
    bone('Wrist'+side,'Elbow'+side,(s*.267,-.627,.318))
    bone('Thigh'+side,'Pelvis',(s*.142,.04,-.485))
    bone('Knee'+side,'Thigh'+side,(s*.168,-.275,-.403))
    bone('Hock'+side,'Knee'+side,(s*.155,-.51,-.615))
    bone('Foot'+side,'Hock'+side,(s*.155,-.67,-.609))
    bone('Ear'+side,'Head',(s*.171,.656,.631))


def ramp(v, a, b):
    t = np.clip((v-a)/(b-a),0,1)
    return t*t*(3-2*t)


# Partition the surface first, then blend near joints. The inner belly and
# the tail pass close to other limbs and need independent influence masks.
weights = np.zeros((len(x),len(names)))
def chain(keys, mask, *splits):
    for key, split in zip(keys, (*splits,0)):
        weights[:,names.index(key)] = mask*(1-split)
        mask = mask*split


tail = ramp(-z,.68,.74)*ramp(.24-y,0,.19)*ramp(abs(x),.096,.051)
chain(['Tail','TailMid','TailEnd'],tail,ramp(-y,-.04,.21),ramp(-y,.27,.51))
# Keep the sternum between the forelegs. Blend onto a sliding shoulder
# blade above each humerus, leaving the ribcage free of elbow rotation.
fore = ramp(z,.046,.217)*ramp(-y,-.304,.027)*ramp(abs(x),.087,.225)
fore = np.maximum(fore,ramp(-y,.21,.347)*ramp(abs(x),.069,.132)*ramp(z,.012,.17))
rear = (1-tail)*ramp(-z,.15,.36)*ramp(-y,-.12,.23)*np.maximum(ramp(abs(x),.035,.13),ramp(-y,.21,.34))
ears = ramp(y,.65,.724)*ramp(abs(x),.09,.155)
for s, side in [(-1,'R'),(1,'L')]:
    chain([k+side for k in ['Scapula','Shoulder','Elbow','Wrist']],fore*(x*s>0),
          ramp(-y,-.106,.12),ramp(-y,.13,.385),ramp(-y,.528,.69))
    chain([k+side for k in ['Thigh','Knee','Hock','Foot']],rear*(x*s>0),
          ramp(-y,.09,.345),ramp(-y,.39,.535),ramp(-y,.627,.709))
    chain(['Ear'+side],ears*(x*s>0))
chain(['Pelvis','Spine','Chest','Neck','Head'],1-tail-fore-rear-ears,
      ramp(z,-.44,-.025),ramp(z,-.08,.32),ramp(z+y*.34,.35,.642),ramp(z+y*.13,.501,.714))
assert weights.min()>-.001
# Diffuse the shoulder weights over surface neighbours, welding UV seams
# for the weights only. Adjacent limbs must not share influences in air.
_, weld = np.unique(np.column_stack((x,y,z)).round(5),axis=0,return_inverse=True)
weld = weld.ravel()
acc = doc['accessors'][primitive['indices']]
offset = doc['bufferViews'][acc['bufferView']]['byteOffset']
faces = weld[np.frombuffer(data, '<u4',offset=offset,count=acc['count'])].reshape(-1,3)
edges = csr_matrix((np.ones(faces.size),(faces.ravel(),np.roll(faces,1,axis=1).ravel())))
edges = edges+edges.T
degree = np.maximum(1,edges.sum(axis=1).A)
# The source mesh has an abrupt ridge around the outer elbow. Refit it
# to the taper of the forearm, without crossing from one limb to another.
points=np.zeros((len(degree),3))
points[weld]=np.column_stack((x,y,z))
u,h,v=points.T.copy()
zone=ramp(v,.09,.202)*ramp(v,.54,.422)*ramp(h,.111,-.078)*ramp(h,-.634,-.43)
outer=zone*ramp(abs(u),.277,.365)
width=np.interp(-h,[-.1,.0,.115,.226,.30,.36,.48,.59],[.398,.394,.391,.382,.373,.362,.343,.329])
axis=.29+.031*ramp(-h,.294,.57)
outline=width-.12*((v-axis)/.163)**2
points[:,0]+=outer*np.sign(u)*(outline-abs(u))*.82
# Relax the surface along its tangent, then recompute continuous normals
# across the original UV islands. Preserve the skull and paw pads exactly.
def normals(p):
    a,b,c=p[faces].transpose(1,0,2)
    n=np.zeros_like(p)
    np.add.at(n,faces.ravel(),np.repeat(np.cross(b-a,c-a),3,axis=0))
    return n/np.maximum(1e-8,np.linalg.norm(n,axis=1)[:,None])
for _ in range(7):
    n=normals(points)
    step=edges@points/degree-points
    points+=(zone*ramp(abs(u),.144,.252))[:,None]*(.42*step-.29*n*(step*n).sum(axis=1)[:,None])
def vector_data(key):
    entry=doc['accessors'][primitive['attributes'][key]]
    start=doc['bufferViews'][entry['bufferView']].get('byteOffset',0)+entry.get('byteOffset',0)
    return np.frombuffer(data,'<f4',offset=start,count=entry['count']*3).reshape(-1,3)
vector_data('POSITION')[:]=points[weld]
doc['accessors'][0].update(min=points.min(axis=0).tolist(),max=points.max(axis=0).tolist())
normal=vector_data('NORMAL')
region=(zone*ramp(abs(u),.14,.26))[weld,None]
normal[:]+=region*(normals(points)[weld]-normal)
normal[:]/=np.maximum(1e-8,np.linalg.norm(normal,axis=1)[:,None])
del normal
surface = np.zeros((weld.max()+1,len(names)))
mask = (ramp(z,.03,.16)*ramp(-y,-.22,.02)*ramp(y,-.61,-.42))[:,None]
for _ in range(8):
    surface[weld] = weights
    weights += mask*.68*((edges@surface/degree)[weld]-weights)
joints = np.argsort(-weights,axis=1)[:,:4]
w = np.take_along_axis(weights,joints,axis=1)
primitive['attributes'].update(JOINTS_0=accessor(joints,'VEC4','<u2'),WEIGHTS_0=accessor(w/w.sum(axis=1,keepdims=True),'VEC4'))
ibm = np.tile(np.eye(4),(len(names),1,1))
ibm[:,3,:3] = -np.array(origins)
doc['skins']=[dict(name='Panthera',skeleton=1,joints=list(range(1,len(nodes))),inverseBindMatrices=accessor(ibm,'MAT4'))]
doc['animations']=[]


def clip(name,times,tracks):
    samples=np.linspace(0,times[-1],round(times[-1]*60)+1)
    t=accessor(samples,'SCALAR')
    anim=dict(name=name,samplers=[],channels=[])
    for key,vals in tracks.items():
        assert len(vals)==len(times)
        keys=Rotation.from_euler('xyz',vals,degrees=True)
        rotation=RotationSpline(times,keys)(samples).as_quat()
        anim['channels'].append(dict(sampler=len(anim['samplers']),target=dict(node=names.index(key)+1,path='rotation')))
        anim['samplers'].append(dict(input=t,output=accessor(rotation,'VEC4'),interpolation='LINEAR'))
    doc['animations'].append(anim)


def bend(*args):
    return [(a,0,0) for a in args]


# Frame the bound with a short gathering stride and a braking step.
# The two front paws reach their lowest point 70 ms apart.
times=[0,.16,.29,.43,.54,.72,.89,1.025,1.14,1.22,1.31,1.45,1.68,2.04,2.42]
pounce=dict(
    Spine=bend(6,10,9,-6,-10,-9,-4,1,6,8,5,2,-2,-1,0),
    Chest=bend(6,9,8,-4,-6,-3,1,5,7,8,6,4,2,1,0),
    Neck=bend(1,3,1,8,9,7,2,-2,-6,-9,-6,-5,0,2,0),
    Head=bend(-10,-17,-16,0,6,4,0,-4,-3,-1,1,2,1,0,0),
    Tail=bend(18,29,42,63,80,94,91,78,68,56,41,23,14,6,0),
    TailMid=bend(3,-9,-22,-30,-28,-18,-4,11,21,25,19,9,-7,-4,0),
    TailEnd=bend(9,12,8,1,-8,-12,-7,-6,-11,-18,-26,-17,5,7,0))
for sign,side in [(-1,'R'),(1,'L')]:
    lead=side=='R'
    pounce['Scapula'+side]=[(a,0,sign*b) for a,b in zip(
        [3,6,3,-6,-14,-19,-18,-14,-7,3,8,5,1,0,0],
        [0,1,2,3,6,7,5,3,1,-1,-1,1,0,0,0])]
    pounce['Shoulder'+side]=bend(24,36,27 if lead else 41,-18 if lead else 6,
        -42 if lead else -27,-53,-58,-55 if lead else -61,-29 if lead else -47,
        4 if lead else -21,19 if lead else 7,14,5,-2,0)
    pounce['Elbow'+side]=bend(-57,-74,-62,-48,-36,-23,-14,-9,-12,-29,-44,-31,-12,-2,0)
    pounce['Wrist'+side]=bend(18,19,27,57,83,89,80,60,28,8,14,9,4,1,0)
    pounce['Thigh'+side]=bend(-28,-37,-42,9,39,58+sign*6,51+sign*6,26,1,-24,-33,-12,4,-2,0)
    pounce['Knee'+side]=bend(46,58,68,17,6,-7,10,33,47,63,60,28,-4,3,0)
    pounce['Hock'+side]=bend(-21,-31,-39,-17,12,13,1,-27,-35,-40,-31,-15,1,0,0)
    pounce['Foot'+side]=bend(3,9,13,12,19,21,14,9,2,-3,2,5,-1,0,0)
    pounce['Ear'+side]=[(-.35*a,0,-.84*sign*a) for a in [9,15,20,24,26,31,32,31,29,24,18,14,7,3,0]]
clip('Pounce',times,pounce)
clip('Offer',[0,.24,.53,.82,1.12,1.52,1.85],dict(
    ScapulaL=bend(0,5,-1,-9,-13,-14,-13),
    ShoulderL=bend(0,8,3,-12,-29,-37,-36),ElbowL=bend(0,-23,-51,-57,-52,-44,-45),
    WristL=bend(0,38,80,94,92,82,83),Chest=[(0,0,r) for r in [0,3,5,4,3,2,2]],
    Head=[(a,b,c) for a,b,c in [(0,0,0),(4,0,-3),(7,2,-5),(5,2,-6),(2,0,-7),(1,0,-6),(0,0,-6)]]))
doc['buffers'][0]['byteLength']=len(data)
header=json.dumps(doc,separators=(',',':')).encode()
header+=b' '*(-len(header)%4)
Path('forest/bengal.glb').write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(data),len(header),b'JSON')+header+struct.pack('<I4s',len(data),b'BIN\0')+data)
