"""Model the sign in metres. Requires fontTools, Shapely, mapbox-earcut and trimesh."""
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from shapely.geometry import Polygon, LineString, box
from shapely import affinity, union_all
import numpy as np
import trimesh as tm

class Outline(BasePen):
    def __init__(self):
        super().__init__(None)
        self.polys=[]
    def _moveTo(self,p):
        self.path=[p]
    def _lineTo(self,p):
        self.path.append(p)
    def _qCurveToOne(self,c,p):
        a=np.array(self.path[-1])
        for t in np.linspace(.2,1,5):
            self.path.append((1-t)**2*a+2*t*(1-t)*np.array(c)+t*t*np.array(p))
    def _closePath(self):
        self.polys.append(Polygon(self.path).buffer(0))

font=TTFont('/System/Library/Fonts/Supplemental/Georgia.ttf')
glyphs=font.getGlyphSet()
def letters(string,width,y):
    x=0
    shapes=[]
    for ch in string:
        g=glyphs[font.getBestCmap()[ord(ch)]]
        pen=Outline()
        g.draw(pen)
        poly=Polygon()
        for contour in pen.polys:
            poly=poly.symmetric_difference(contour)
        shapes.append(affinity.translate(poly,x))
        x+=g.width+25
    poly=union_all(shapes)
    x0,_,x1,_=poly.bounds
    poly=affinity.translate(poly,-(x0+x1)/2)
    scale=width/(x1-x0)
    return affinity.translate(affinity.scale(poly,scale,scale,origin=(0,0)),0,y).buffer(.0013)

# A carved ridgeline above two lines of recessed, ivory-filled lettering.
line=LineString([(-.24,.225),(-.143,.234),(-.105,.263),(-.076,.248),(-.013,.307),(.026,.264),(.056,.278),(.123,.229),(.24,.225)])
inlay=union_all([letters('Welcome to',1.23,.036),letters('Vasu’s journey',1.55,-.177),line.buffer(.005)])
rng=np.random.default_rng(55)
outline=[]
for side in [1,-1]:
    for x in np.linspace(-.94*side,.94*side,134):
        outline.append((x,side*(.376+.005*np.sin(x*18)+rng.normal(0,.0025))))
    outline.extend([(side*.968,side*.344),(side*.97,-side*.34)])
plank=Polygon(outline).buffer(.006,join_style='round')
scene=tm.Scene()
def solid(name,shape,z,d):
    pieces=shape.geoms if shape.geom_type=='MultiPolygon' else [shape]
    mesh=tm.util.concatenate([tm.creation.extrude_polygon(p,d,engine='earcut') for p in pieces if p.area>1e-8])
    mesh.apply_translation([0,0,z])
    scene.add_geometry(mesh,node_name=name,geom_name=name)
solid('Slab',plank,-.098,.0899)
solid('Face',plank.buffer(-.005).difference(inlay),-.008,.008)
solid('Ivory',inlay,-.008,.003)
for i,x in enumerate([-.81,.81]):
    post=tm.creation.extrude_polygon(box(-.069,-.071,.069,.071).buffer(.007),1.85,engine='earcut')
    post.apply_transform(tm.transformations.rotation_matrix(-np.pi/2,[1,0,0]))
    post.apply_translation([x,-1.55,-.177])
    scene.add_geometry(post,node_name='Post'+str(i))
    for j,y in enumerate([-.234,.234]):
        pin=tm.creation.cylinder(radius=.023,height=.122,sections=8)
        pin.apply_translation([x,y,-.051])
        scene.add_geometry(pin,node_name='Pin'+str(i)+str(j))
scene.export('forest/welcome.glb')
