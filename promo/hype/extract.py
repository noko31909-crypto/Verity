import glob, json, os, subprocess, sys

D = os.path.dirname(os.path.abspath(__file__))
plan = json.load(open(os.path.join(D, 'plan.json')))
only = set(sys.argv[1:])


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.stderr.write(r.stderr[-2000:])
        raise SystemExit('ffmpeg failed')


for s in plan['shots']:
    if only and s['id'] not in only:
        continue
    out = os.path.join(D, 'frames', s['id'])
    if s['kind'] == 'video':
        os.makedirs(out, exist_ok=True)
        for f in glob.glob(os.path.join(out, '*.jpg')):
            os.remove(f)
        dur = s['t1'] - s['t0']
        sp = s.get('speed', 1.0)
        vf = f'setpts=PTS/{sp}'
        vf += ',minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:vsbmc=1' if s.get('interp') else ',fps=30'
        vf += ',scale=1920:1080:flags=lanczos'
        run(['ffmpeg', '-y', '-ss', str(s['ss']), '-t', f'{dur * sp + 0.2:.3f}', '-i', os.path.join(D, s['src']),
             '-vf', vf, '-frames:v', str(round(dur * 30)), '-q:v', '2', os.path.join(out, '%04d.jpg')])
    elif s['kind'] == 'phones':
        for k, (pat, ss) in enumerate(zip(s['srcs'], s['ss'])):
            o = os.path.join(out, str(k))
            os.makedirs(o, exist_ok=True)
            src = sorted(glob.glob(os.path.join(D, pat)))[0]
            dur = s['t1'] - s['t0']
            run(['ffmpeg', '-y', '-ss', str(ss), '-t', f'{dur + 0.2:.3f}', '-i', src, '-vf', 'fps=30,scale=720:1280:flags=lanczos',
                 '-frames:v', str(round(dur * 30)), '-q:v', '2', os.path.join(o, '%04d.jpg')])
    elif s['kind'] == 'still':
        os.makedirs(out, exist_ok=True)
        run(['ffmpeg', '-y', '-i', os.path.join(D, s['src']), '-q:v', '2', os.path.join(out, 'still.jpg')])
    else:
        continue
    n = len(glob.glob(os.path.join(out, '**', '*.jpg'), recursive=True))
    print(s['id'], n, 'кадров')
