import subprocess,re,html,json
N=[
("medicine-and-health","Penicillin","medicine",1945),("medicine-and-health","Insulin","medicine",1923),
("medicine-and-health","X-ray imaging","physics",1901),("medicine-and-health","mRNA vaccines","medicine",2023),
("medicine-and-health","CT scanning","medicine",1979),("medicine-and-health","MRI","medicine",2003),
("medicine-and-health","In vitro fertilisation (IVF)","medicine",2010),("medicine-and-health","Artemisinin malaria therapy","medicine",2015),
("medicine-and-health","Organ transplantation","medicine",1990),("medicine-and-health","Blood groups and safe transfusion","medicine",1930),
("communication-and-computing","Transistor","physics",1956),("communication-and-computing","Integrated circuit","physics",2000),
("communication-and-computing","Optical fibre communication","physics",2009),("communication-and-computing","Wireless telegraphy (radio)","physics",1909),
("energy-and-transport","Blue LED / efficient LED lighting","physics",2014),("energy-and-transport","Lithium-ion battery","chemistry",2019),
("energy-and-transport","Nuclear fission","chemistry",1944),("energy-and-transport","Photoelectric effect (basis of solar cells)","physics",1921),
("scientific-breakthroughs","DNA double helix","medicine",1962),("scientific-breakthroughs","Quantum theory (energy quanta)","physics",1918),
("scientific-breakthroughs","Germ theory (tuberculosis bacillus)","medicine",1905),("scientific-breakthroughs","Cosmic microwave background (Big Bang evidence)","physics",1978),
("scientific-breakthroughs","Gravitational waves detection","physics",2017),("scientific-breakthroughs","Higgs mechanism","physics",2013),
("scientific-breakthroughs","Radioactivity","physics",1903),("scientific-breakthroughs","Discovery of the electron","physics",1906),
]
out=[]
for c,i,f,y in N:
    u=f"https://www.nobelprize.org/prizes/{f}/{y}/summary/"
    t=subprocess.run(["curl","-sL","-m","20","-A","Mozilla/5.0 research-bot",u],capture_output=True,text=True).stdout
    m=re.search(r'content="(The Nobel Prize[^"]*?was awarded[^"]*)"',t)
    out.append((c,i,u,html.unescape(m.group(1)) if m else "MISSING"))
json.dump(out,open("nobel.json","w"),indent=0)
for o in out: print(o[1],"|",o[3][:200])
