import csv,sys
D="2026-11-01"
rows=[l.rstrip("\n").split("\t") for l in open(sys.argv[1]) if l.strip()]
with open("/workspace/thebigideas/research/facts.csv","a",newline="") as f:
    w=csv.writer(f)
    for r in rows: assert len(r)==6,r; w.writerow(r+[D])
print(len(rows))
