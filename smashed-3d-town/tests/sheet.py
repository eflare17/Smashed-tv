# python sheet.py out/all.jpg name name ... : puts pictures from out/ on one sheet, to look at them all at once (needs pip install pillow)
import sys
from PIL import Image
k=sys.argv[2:];S=Image.new('RGB',(1600,450*((len(k)+1)//2)))
for i,f in enumerate(k):S.paste(Image.open(f'out/{f}.jpg').resize((800,450)),(800*(i%2),450*(i//2)))
S.save(sys.argv[1],quality=85)
