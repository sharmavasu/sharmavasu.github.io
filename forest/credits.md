## Surface materials

Diffuse and normal maps from Poly Haven (CC0).

- [Forest Ground 04](https://polyhaven.com/a/forest_ground_04)
- [Leafy Grass](https://polyhaven.com/a/leafy_grass)
- [Lichen Rock](https://polyhaven.com/a/lichen_rock)
- [Rough Wood](https://polyhaven.com/a/rough_wood)
- [Dark Rock](https://polyhaven.com/a/dark_rock)
- [Leaves Forest Ground](https://polyhaven.com/a/leaves_forest_ground)
- [Ganges River Pebbles](https://polyhaven.com/a/ganges_river_pebbles)
- [Knotted Pine Bark](https://polyhaven.com/a/knotted_pine_bark)

AI-generated textures supply fine needle detail on individual boughs (branch.webp), facial detail on the tiger (rise.webp), and book spines, rug, field journal and walnut for the hut interior (study.png).

## Wildlife

[Bengal tiger base mesh](https://mint.gg/free-3d-models/tiger) from Mint, CC0. The exported [bengal.glb](bengal.glb) includes the custom skin, 26 joints and Pounce and Offer animation tracks. To rebuild it, run the script in [tools/rig_tiger.py](../tools/rig_tiger.py) from the project root with the original GLB as its argument. Requires NumPy and SciPy.

World-space travel, foreleg placement, camera motion and breathing are controlled in [tiger.js](../tiger.js). [skin.js](../skin.js) combines dual quaternion and linear skinning. [coat.js](../coat.js) adds whiskers, skinned guard hairs and the face material using rise.webp as a detail texture. These runtime details are only visible in the game.

## Flora and geology

The following CC0 assets from Poly Haven are packaged into local GLBs with their textures. Foliage uses separate alpha maps.

- [Fern 02](https://polyhaven.com/a/fern_02)
- [Shrub 03](https://polyhaven.com/a/shrub_03)
- [Nettle Plant](https://polyhaven.com/a/nettle_plant)
- [Mossy rocks](https://polyhaven.com/a/rock_moss_set_01)
- [Pine roots](https://polyhaven.com/a/pine_roots)
- [Dead tree trunk](https://polyhaven.com/a/dead_tree_trunk)
- [Small pine sapling](https://polyhaven.com/a/pine_sapling_small)
- [Fir tree 01](https://polyhaven.com/a/fir_tree_01)
- [Medium fir sapling](https://polyhaven.com/a/fir_sapling_medium)
- [Small tree 02](https://polyhaven.com/a/tree_small_02)

[canopy.js](../canopy.js) builds the additional conifers at runtime. [understory.js](../understory.js) generates the folded fern leaflets along the trail. [trail_sign.py](../tools/trail_sign.py) builds the engraved timber sign.

## Terrain

[Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) was accessed on 2026-12-19. [terrain.py](../tools/terrain.py) converts nine Mapzen Terrarium tiles around Manali to the height field in manali.dem. [relief.py](../tools/relief.py) bakes the grid into manali.relief with additional procedural erosion, slope detail and shadows. The game adjusts the relief and valley floor for the trail. Global SRTM and GMTED2010 data courtesy of the U.S. Geological Survey. Global ETOPO1 data from NOAA. See [Mapzen terrain sources and attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

## Soundscape

The ambient loop uses a filtered, crossfaded recording of [Birdsong mild sunny day](https://commons.wikimedia.org/wiki/File:Birdsong_mild_sunny_day.ogg) by stephan (public domain). The jump uses two edited excerpts from [Tiger sound effect](https://commons.wikimedia.org/wiki/File:Tiger_sound_effect.wav) by Zagzav12 (CC0). The tiger’s dialogue appears as a subtitle.

[trisul.py](../tools/trisul.py) converts 40 additional Mapzen elevation tiles at zoom 12 around Trisul and Nanda Devi to the radial terrain mesh data in trisul.bin. The game compresses distances and adjusts the field of view for the trail. The photograph [Panorama of Himalayas from Ranikhet](https://commons.wikimedia.org/wiki/File:Panorama_of_Himalayas_from_Ranikhet,_Uttarakhand,_India.jpg) by Harshit SR and UnpetitproleX was a visual reference only.

## Rendering

Three.js r170, GLTFLoader, BufferGeometryUtils and Reflector are used under the [MIT license](../three-LICENSE.txt).
The meshoptimizer decoder is distributed under its [MIT license](../meshopt-LICENSE.md).

## Freiburg
`freiburg.webp` is an illustrative landscape generated with the built-in OpenAI image generation tool. It does not depict the thesis test site. Prompt used for the background:

Wide 16:9 cinematic photoreal landscape photograph for the background of a kite flying game. Looking slightly upward from a sunny grassy hilltop meadow above Freiburg im Breisgau in southwest Germany. Top 72 percent of the entire frame must be uninterrupted expansive deep clear blue sky, subtly graduated to pale blue at horizon with sparse thin cirrus wisps and a few gorgeous sunlit summer cumulus clouds around the edges, open rich blue central sky. In the bottom quarter only, layers of rolling, densely forested dark green Black Forest hills at right and a glimpse across Freiburg's sunlit old town in the valley, with red tile rooftops clustered around the single delicate Gothic spire of Freiburg Minster slightly left of centre, receding atmospheric haze and distant Vosges beyond. At very bottom edge, close, textured long green grasses and scattered tiny white daisies and golden wildflowers glistening in slanting warm late afternoon light coming from out of frame left. Bright, natural, beautifully detailed but realistic colors, high quality travel photography shot on full frame DSLR. No people, no aircraft or kites, no white contrails, no wind turbines, no text, no graphics, no watermarks. Very low horizon, vast sky.

## Title screen

`dusk.webp` is an original illustrative Himalayan valley at dusk, generated with OpenAI image generation for the mode picker. It is separate from the terrain rendered during play.

## Aachen

The Katschhof scene draws on [Aachen Cathedral](https://www.aachenerdom.de/en/a-place-of-history/architecture-and-history-of-the-building/), [Rathaus Aachen](https://rathaus-aachen.de/baugeschichte/) and [the square](https://www.aachen-tourismus.de/aachen-entdecken/details/poi/katschhof/). The buildings are original 3D interpretations. The lab and shop locations are fictional. See [town materials](../aachen/town/credits.md) for the CC0 scans.
