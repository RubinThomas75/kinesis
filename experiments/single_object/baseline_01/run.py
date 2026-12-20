"""Coordinator-only utilities. No model calls or git writes."""
from pathlib import Path
import csv, hashlib, json, sys, subprocess
HERE=Path(__file__).resolve().parent
DATA=json.loads((HERE/'schedule.json').read_text())
ROOT=HERE/'results'
def require(ok,msg):
    if not ok: raise SystemExit(msg)
def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for block in iter(lambda:f.read(1048576),b''): h.update(block)
    return h.hexdigest()
def validate():
    expected=set(DATA['models'])
    require(len(DATA['trials'])==4 and len(expected)==6,'Expected four trials and six models')
    require(len({v['sha256'] for v in DATA['trials'].values()})==4,'Duplicate input')
    for key,t in DATA['trials'].items():
        require(len(t['order'])==6 and set(t['order'])==expected,key+' schedule mismatch')
def preflight():
    for key,t in DATA['trials'].items():
        data=subprocess.check_output(['curl','-fsSL','--retry','2','--max-time','60',t['url']])
        require(hashlib.sha256(data).hexdigest()==t['sha256'],key+' input mismatch')
        print(key,len(data),'verified')
def index(root):
    rows=[]
    for key,t in DATA['trials'].items():
        for model in t['order']:
            folder=root/key/model
            require(folder.is_dir(),str(folder)+' missing')
            f=folder/'run.json'
            require(f.is_file(),str(f)+' missing')
            rec=json.loads(f.read_text())
            require(rec.get('model')==model and rec.get('trial')==key and rec.get('input_sha256')==t['sha256'],str(f)+' metadata mismatch')
            status=rec.get('status')
            require(status in ['submitted','no_implementation','interrupted','unavailable','export_failed'],str(f)+' bad status')
            require(str(rec.get('notes') or '').strip(),str(f)+' missing notes')
            if status=='submitted':
                require(any(p.is_file() and p.stat().st_size for p in (folder/'files').rglob('*')),str(folder)+' missing artifacts')
            rows.append([key,model,status,rec.get('elapsed_s'),rec.get('cost_usd'),len([p for p in (folder/'files').rglob('*') if p.is_file()])])
    require((root/'audit.md').is_file(),'Add audit.md before indexing')
    with (root/'index.csv').open('w',newline='') as f:
        w=csv.writer(f);w.writerow(['trial','model','status','elapsed_s','cost_usd','artifact_count']);w.writerows(rows)
    files=[]
    for p in sorted(root.rglob('*')):
        require(not p.is_symlink(),str(p)+' symlink')
        if not p.is_file() or p==root/'SHA256SUMS':continue
        require(p.stat().st_size<=90*1024**2,str(p)+' split this file first')
        require(not p.name.startswith('.env') and p.suffix.lower() not in ('.pem','.key','.p12') and not {'.git','node_modules','.venv'}.intersection(p.relative_to(root).parts),'Review '+str(p))
        files.append(sha(p)+'  '+p.relative_to(root).as_posix())
    (root/'SHA256SUMS').write_text('\n'.join(files)+'\n')
    print(len(rows),'records,',sum(r[2]=='submitted' for r in rows),'submissions,',len(files),'files indexed')
if __name__=='__main__':
    validate()
    args=sys.argv[1:]
    if args==['preflight']:preflight()
    elif args==['index']:index(ROOT)
    elif len(args)==2 and args[0]=='prompt' and args[1] in DATA['trials']:
        print(DATA['trials'][args[1]]['url']);print(DATA['instruction'])
    else:raise SystemExit('Usage: run.py preflight | prompt T01 | index')
