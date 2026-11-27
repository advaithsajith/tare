"""TARE — the specimen jar and the oil can, built in Blender with Part 1's helpers.

    blender -b --factory-startup --python tare/tools/make_jar.py
    python tare/tools/crunch_jar.py
Model `jar`, parts: jar (glass, 0.42 m), lid (steel screw lid), can (oil can with a spout).
"""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'hanging-weight', 'tools', 'make_assets.py')
code = open(SRC, encoding='utf-8').read()
head = code[:code.index('# ------------------------------------------------------------------ THE GRADER')]
ns = {'__file__': os.path.join(HERE, 'make_assets.py'), '__name__': 'helpers'}
exec(compile(head, SRC, 'exec'), ns)
globals().update(ns)
MAT['glass'] = material('M_glass', lambda nt: mix(nt, ramp(nt, noise(nt, objco(nt), 6.0, 2.0), [(0.45, 0.0), (0.6, 1.0)]), rgb(nt, (0.34, 0.5, 0.42)), rgb(nt, (0.75, 0.9, 0.8))))
MAT['lidm'] = material('M_lid', lambda nt: grime(nt, rgb(nt, (0.5, 0.5, 0.48)), (0.25, 0.12, 0.05), 14.0, 0.7))
MAT['canm'] = material('M_can', lambda nt: grime(nt, rgb(nt, (0.55, 0.06, 0.04)), (0.12, 0.03, 0.02), 10.0, 0.6))
j = Asset('jar', ['glass', 'lidm', 'canm'])
jar = j.part('jar', (0, 0, 0))
j.loft(jar, 'glass', [(0, 0.15, 0.15, 0, 0), (0.03, 0.17, 0.17, 0, 0), (0.32, 0.17, 0.17, 0, 0), (0.37, 0.12, 0.12, 0, 0), (0.42, 0.12, 0.12, 0, 0)], 10)
lid = j.part('lid', (2, 0, 0.42))
j.loft(lid, 'lidm', [(0.41, 0.135, 0.135, 2, 0), (0.47, 0.135, 0.135, 2, 0)], 10)
can = j.part('can', (4, 0, 0))
j.box(can, 'canm', (4, 0, 0.17), (0.2, 0.3, 0.34)); j.box(can, 'lidm', (4, -0.06, 0.37), (0.12, 0.03, 0.06))
j.loft(can, 'lidm', [(0.34, 0.03, 0.03, 4, 0.1), (0.44, 0.02, 0.02, 4, 0.16), (0.5, 0.012, 0.012, 4, 0.24)], 5)
j.finish(); unwrap(j.ob, 0.03); bake(j.ob, 128, 'jar'); export(j)
print('JAR DONE')
