"""Create the original stereo rain loop used by the independent prototype."""
import io, subprocess, wave
from pathlib import Path
import numpy as np

rate, seconds = 24000, 26
n = rate * seconds
rng = np.random.default_rng(1732)
freq = np.fft.rfftfreq(n, 1/rate)

def bed(low, hi):
    spec = np.fft.rfft(rng.standard_normal(n))
    scale = (freq / (freq + low)) ** 2 / (1 + (freq / hi) ** 2)
    signal = np.fft.irfft(spec * scale)
    return signal / np.std(signal)

def lay(out, samples, t0, gain, pan):
    ix = (np.arange(len(samples)) + int(t0*rate)) % n
    out[ix, 0] += gain * (1 - pan) ** .5 * samples
    out[ix, 1] += gain * pan ** .5 * samples

out = np.repeat((.018*bed(80, 2700) + .007*bed(12, 200))[:,None], 2, axis=1)
out += np.column_stack([.006*bed(800, 4300), .006*bed(800, 4300)])
for _ in range(380):
    frames = int(rng.uniform(.023, .072)*rate)
    t = np.arange(frames)/rate
    f = rng.uniform(500, 2250)
    drip = (np.sin(2*np.pi*f*t)*(0.4 + 0.6*rng.random(frames)) + .25*rng.standard_normal(frames))
    drip *= np.exp(-t*60)*np.minimum(1, t/.003)
    lay(out, drip, rng.uniform(0, seconds), rng.uniform(.002, .021), rng.uniform(.04, .96))
for t0, pan in [(7.4,.2),(19.8,.77)]:
    t = np.arange(int(rate*2.3))/rate
    timber = np.sin(2*np.pi*(82*t + 11*np.sin(t*2))) + .30*np.sin(2*np.pi*(161*t - 9*np.sin(t*1.3)))
    lay(out, timber*np.sin(np.pi*t/2.3)**3, t0, .006, pan)

data = io.BytesIO()
with wave.open(data, 'wb') as wav:
    wav.setparams((2, 2, rate, 0, 'NONE', 'not compressed'))
    wav.writeframes((np.clip(out,-.9,.9)*32767).astype('<i2').tobytes())

base = Path(__file__).resolve().parents[1] / 'dist' / 'art'
base.mkdir(parents=True,exist_ok=True)
subprocess.run(['ffmpeg','-v','error','-y','-i','pipe:0','-c:a','libvorbis','-q:a','3',str(base/'rain.ogg')],input=data.getvalue(),check=True)
