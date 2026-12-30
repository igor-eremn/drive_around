import json,wave
T=json.load(open('timeline.json'));rate=44100;buf=bytearray(int(T['seconds']*rate)*2)
for s in T['scenes']:
    for l in s['lines']:
        w=wave.open(l['file']);assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(rate,1,2)
        d=w.readframes(w.getnframes());a=int(l['start']*rate)*2;buf[a:a+len(d)]=d
w=wave.open('voice.wav','wb');w.setparams((1,2,rate,0,'NONE',''));w.writeframes(bytes(buf));w.close()
