import json,re,sys
REPO='/home/claude/niassetafsir-nextjs'
POEM = re.compile(r"^(يا ?همة الشيخ|ياهمة الشيخ|لنا بهذا المحضر|ولتعطفي بنظرة|تأتي لنا بالظفر|يا همة)")
BASM = re.compile(r"^(أعوذ بالله|بسم الله|اللهم صل)")
DI=re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff\u0640]')
def norm(s):
    s=DI.sub('',s); s=re.sub('[أإآٱ]','ا',s); s=s.replace('ى','ي').replace('ة','ه')
    return re.findall(r'[\u0621-\u064a]+',s)
def grams(w): return set(zip(w,w[1:])) or set((x,) for x in w)
def cur(L):
    b=json.load(open(f'{REPO}/src/data/lessons/{L:02d}.json'))['arabicBody']
    return [l for l in b.split('\n') if l.strip() and not (POEM.match(l.strip()) or BASM.match(l.strip()))]
def align(L):
    d=json.load(open(f'/home/claude/drafts/{L:02d}.json')); D=d['paragraphs']; C=cur(L)
    dg=[grams(norm(p['ar'])) for p in D]; cg=[grams(norm(c)) for c in C]
    def sim(i,j):
        a=dg[i]
        return len(a&cg[j])/max(1,len(a)) if a else 0
    n,m=len(D),len(C); NEG=-1e9
    # DP: best[i][j] = best score with draft i assigned to j (monotone)
    import array
    best=[[NEG]*m for _ in range(n)]; back=[[-1]*m for _ in range(n)]
    S=[[sim(i,j) for j in range(m)] for i in range(n)]
    for j in range(m): best[0][j]=S[0][j]-0.02*j
    for i in range(1,n):
        run=NEG; arg=-1
        for j in range(m):
            if best[i-1][j]>run: run=best[i-1][j]; arg=j
            best[i][j]=run+S[i][j]; back[i][j]=arg
    j=max(range(m),key=lambda j:best[n-1][j]); A=[0]*n
    for i in range(n-1,-1,-1): A[i]=j; j=back[i][j]
    return d,D,C,A,S
if __name__=='__main__':
    for L in range(19,57):
        d,D,C,A,S=align(L)
        lo=[(i,A[i],round(S[i][A[i]],2)) for i in range(len(D)) if S[i][A[i]]<0.5 and D[i]['ar'].strip()]
        miss=[j for j in range(len(C)) if j not in A]
        multi=[j for j in set(A) if A.count(j)>1]
        print(L,'draft',len(D),'site',len(C),'low',len(lo),'noEN',miss[:12],'joined',sorted(multi)[:10], lo[:4])
