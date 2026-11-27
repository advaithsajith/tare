"""Palette-crunch the jar bake: python tools/crunch_jar.py"""
import os
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
im = Image.open(os.path.join(R, 'tools', 'bakes', 'm_jar_raw.png')).convert('RGB').resize((64, 64), Image.BOX).quantize(colors=24, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
im.save(os.path.join(R, 'assets', 'tex', 'm_jar.png'), optimize=True); print('jar')
