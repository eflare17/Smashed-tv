# python3 pack.py out.html : the whole game in one file you can double-click. Everything game/ would fetch is written into it. Only the two-player link still comes off the internet
import base64,json,os,re,sys
G=os.path.join(os.path.dirname(os.path.abspath(__file__)),'game');rd=lambda n:open(os.path.join(G,n),encoding='utf-8').read()
s=rd('index.html');T={'.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.bin':'application/octet-stream'}
kit={n:'data:%s;base64,%s'%(T[os.path.splitext(n)[1]],base64.b64encode(open(os.path.join(G,'street',n),'rb').read()).decode()) for n in sorted(os.listdir(os.path.join(G,'street')))}
js=rd('street.js');n=0
for a in re.findall(r"loc \+ (?:'[^']*'|\([^)]*\)|[A-Za-z_.\[\]]+)(?: \+ '[^']*')?",js): print('  packs',a)
js,n=re.subn(r"loc \+ ((?:'[^']*'|\([^)]*\)|[A-Za-z_.\[\]]+)(?: \+ '[^']*')?)",r"STREET_KIT[\1]",js);assert n,'nothing to pack in street.js'
def put(m):
    f=m.group(1);c=js if f=='street.js' else rd(f);c=c.replace('</script','<\\/script');return ('<script>window.STREET_KIT='+json.dumps(kit)+'</script>\n' if f=='street.js' else '')+'<script>\n'+c+'\n</script>'
s,k=re.subn(r'<script[^>]*src="([\w.-]+\.js)"[^>]*></script>',put,s);open(sys.argv[1],'w',encoding='utf-8').write(s);print('packed',k,'scripts,',len(kit),'files,',round(len(s)/1e6,1),'MB')
