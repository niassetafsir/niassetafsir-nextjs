import numpy as np, numba
@numba.njit(cache=True)
def nw(S, gap):
    n, m = S.shape
    H = np.zeros((n + 1, m + 1), np.float32)
    P = np.zeros((n + 1, m + 1), np.uint8)
    for i in range(1, n + 1):
        H[i, 0] = -gap * i; P[i, 0] = 1
    for j in range(1, m + 1):
        H[0, j] = -gap * j; P[0, j] = 2
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            d = H[i-1, j-1] + S[i-1, j-1]; u = H[i-1, j] - gap; l = H[i, j-1] - gap
            if d >= u and d >= l: H[i, j] = d; P[i, j] = 0
            elif u >= l: H[i, j] = u; P[i, j] = 1
            else: H[i, j] = l; P[i, j] = 2
    pairs = []
    i, j = n, m
    while i > 0 and j > 0:
        if P[i, j] == 0:
            if S[i-1, j-1] > 0: pairs.append((i-1, j-1))
            i -= 1; j -= 1
        elif P[i, j] == 1: i -= 1
        else: j -= 1
    return pairs[::-1]

