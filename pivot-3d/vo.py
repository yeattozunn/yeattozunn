# Phrase plan: where each phrase sits in vo.mp3 (word timings from the TTS), where it lands in the film, and its captions -> vo.json
import json
TEMPO=1.2
W="Batrakov'un 0 .65|önünde .708 1.115|iki 1.393 1.626|savunmacı. 1.684 2.473|Sen 2.856 3.077|Batrakov'sun. 3.146 4.017|Sola 4.226 4.54|vurursan, 4.586 5.213|savunmacı 5.422 5.956|kapatır. 5.991 6.618|Sağa 6.862 7.163|vurursan, 7.21 7.895|o 8.104 8.197|da 8.243 8.336|kapalı. 8.394 8.928|O 9.102 9.195|da 9.276 9.369|araya 9.439 9.764|vurdu. 9.81 10.275|İki 10.6 10.902|ayağın 10.96 11.308|arası, 11.366 11.865|seksen 12.074 12.562|santim. 12.632 13.189|Top 13.433 13.688|geçti, 13.781 14.338|hafif 14.489 14.814|sekti. 14.872 15.418|Kaleci 15.662 16.068|ters 16.126 16.393|ayakta. 16.463 17.043|Gol! 17.287 17.694|Seksen 17.903 18.321|santim. 18.379 18.843|Sen 19.052 19.307|nereye 19.342 19.644|vururdun? 19.679 20.341"
W=[(a,float(b),float(c)) for a,b,c in(q.split() for q in W.split('|'))]
# (words, film start, accent word, caption shown)
P=[(4,.06,2,1),(2,2.25,1,1),(4,4.0,3,1),(5,6.12,4,1),(4,8.05,2,1),(5,9.62,3,1),(4,11.93,3,1),(3,13.72,1,1),(1,15.47,0,0),(2,16.55,0,0),(3,17.5,0,0)]
i=0;out=[]
for n,t,ac,show in P:
    w=W[i:i+n];i+=n;a=w[0][1];d={'iki':'2'} if t<1 else {'seksen':'80'}
    out.append(dict(src=[max(0,a-.04),w[-1][2]+.10],at=t,show=show,accent=ac,words=[[d.get(x,x).replace("'",'’'),round(t+(s-a)/TEMPO,3)] for x,s,e in w],end=round(t+(w[-1][2]-a)/TEMPO,3)))
for a,b in zip(out,out[1:]):assert a['end']<=b['at'],(a,b)
# film time (new) -> original edit time, one slope per shot
WARP=[[0,0],[1.9,1.25],[3.35,2.5],[3.95,3.5],[6.05,5.2],[7.95,6.9],[9.5,8.45],[11.9,10.8],[13.6,12.1],[14.95,13.45],[16.5,15],[19,16.4]]
json.dump(dict(tempo=TEMPO,dur=19.0,warp=WARP,phrases=out),open('vo.json','w'),ensure_ascii=False,indent=0)
print([(p['at'],p['end']) for p in out])
