# python3 pack.py out.html : the whole game in one file you can double-click. Everything game/ would fetch is written into it. Only the two-player link still comes off the internet
import base64,json,os,re,sys
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'game');rd=lambda n:open(os.path.join(G,n),encoding='utf-8').read()
s=rd('index.html');T={'.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.bin':'application/octet-stream'}
kit={n:'data:%s;base64,%s'%(T[os.path.splitext(n)[1]],base64.b64encode(open(os.path.join(G,'street',n),'rb').read()).decode()) for n in sorted(os.listdir(os.path.join(G,'street')))}
js=rd('street.js');n=0
for a in re.findall(r"loc \+ (?:'[^']*'|\([^)]*\)|[A-Za-z_.\[\]]+)(?: \+ '[^']*')?",js): print('  packs',a)
js,n=re.subn(r"loc \+ ((?:'[^']*'|\([^)]*\)|[A-Za-z_.\[\]]+)(?: \+ '[^']*')?)",r"STREET_KIT[\1]",js);assert n,'nothing to pack in street.js'
# an app's preview or a claude.ai page won't let a page fetch anything, not even from itself, so these two are unpacked by hand
for f,w in (("fetch(STREET_KIT['strip.json']).then(r => r.json())","JSON.parse(atob(STREET_KIT['strip.json'].split(',')[1]))"),("fetch(STREET_KIT['strip.bin']).then(r => r.arrayBuffer())","Uint8Array.from(atob(STREET_KIT['strip.bin'].split(',')[1]), c => c.charCodeAt(0)).buffer")):
    assert js.count(f)==1,f; js=js.replace(f,w)
assert 'fetch(' not in js,'street.js still fetches something'
def put(m):
    f=m.group(1);c=js if f=='street.js' else rd(f);c=c.replace('</script','<\\/script');return ('<script>window.STREET_KIT='+json.dumps(kit)+'</script>\n' if f=='street.js' else '')+'<script>\n'+c+'\n</script>'
s,k=re.subn(r'<script[^>]*src="([\w.-]+\.js)"[^>]*></script>',put,s);# inside a frame a click doesn't hand over the keyboard by itself, because the game keeps the click
s,h=re.subn(r'</title>','</title>\n<meta name="claude:search" content="A blocky 3D game with a town at dusk: a house, a main street with a pub and pool table, a tram to a seaside strip with a fun park, a pier, a beach and a cake street. Walk with WASD, press E to use things. Voxel, arcade, open town.">\n<script>for(const e of["pointerdown","mousedown","touchstart"])addEventListener(e,()=>window.focus(),{capture:true,passive:true})</script>',s,count=1);assert h
open(sys.argv[1],'w',encoding='utf-8').write(s);print('packed',k,'scripts,',len(kit),'files,',round(len(s)/1e6,1),'MB')
