"""Export trusted FX Devices draw lists using its offline smoke host (uv run --with lupa)."""
import os, sys, json, math, pathlib
root = pathlib.Path(sys.argv.pop(1)).resolve()
__file__ = str(root/'tools/smoke/run.py')
sys.argv.insert(1,str(root/'BryanChi_FX_Devices'))
exec(compile(open(__file__).read().split('if DBL:\n    # each FX')[0],__file__,'exec'))
L.execute('''
local old = Run_Plugin_Script
local ops = {'RectFilled','RectFilledMultiColor','Rect','Line','CircleFilled','Circle','Text','TextEx','TriangleFilled','Triangle','QuadFilled','Quad','BezierCubic','PushClipRect','PopClipRect','Image'}
function Run_Plugin_Script(path)
  local bak={}
  OPS={}
  for _,op in ipairs(ops) do
    local key='DrawList_'..(op:match('ClipRect') and '' or 'Add')..op
    bak[key]=im[key]
    im[key]=function(dl,...)
      local a={op,...}
      if op=='TextEx' or op=='Image' then a[2]=0 end
      OPS[#OPS+1]=a
    end
  end
  local ok,err=pcall(old,path)
  for k,v in pairs(bak) do im[k]=v end
  if not ok then error(err) end
end
''')
out=pathlib.Path(os.environ.get('GALLERY_OUT','/tmp/fxd-draw'))
out.mkdir(exist_ok=True)
for i,n in enumerate(names):
    if not n.startswith('CLAP: '):continue
    name=n[6:-13]
    # Melda Easy panels hide anonymous host parameters. Supply numbered demo macros.
    if 'No controls in this device' in (pathlib.Path(FXD)/'src/FX Layout Plugin Scripts'/(name+'.lua')).read_text(errors='replace'):
        g.SIM_TRACKS[i+1].fx[1].pn=L.table_from(['Macro '+str(k+1) for k in range(8)]+['']*24+['Device','Bypass'])
    g.SIM_SEL=i+1
    g.OPS=None
    for _ in range(3):step()
    if not g.OPS:continue
    data=[]
    for a in g.OPS.values():
        try:
            row=[a[j] for j in range(1,len(a)+1)]
            if any(not isinstance(v,(float,str,int)) or isinstance(v,float) and not math.isfinite(v) for v in row):continue
            data.append([round(v,2) if isinstance(v,float) else v for v in row])
        except UnicodeError:pass
    (out/(name+'.json')).write_text(json.dumps(data,separators=(',',':')))
    print(n,len(data),flush=True)
