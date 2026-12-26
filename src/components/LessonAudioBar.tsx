'use client';
import { useState, useRef, useMemo, useEffect, type CSSProperties } from 'react';

// Sūrah number → audio URL. `url` is the noise-reduced copy (same length and timing
// as the cassette transfer); `original` is the untouched transfer.
export const AUDIO_MAP: Record<number, { url: string; sura: string; original?: string }> = {
  1:  { sura: 'Al-Fātiḥa',  url: 'https://utfs.io/f/0fMqDcCMURgcneTSRnL4miPvTrgLktfZwYp3I6sSlGuR75WC', original: 'https://utfs.io/f/THPX9CeGNWHPACdXBreV93UpyHCMSiXGWm2Re56A7EPDQaYq' },
  2:  { sura: 'Al-Baqara',  url: 'https://utfs.io/f/0fMqDcCMURgcTAUcXXmnWahE3zsJOt6ScZpmU5Q2Hv0e9LDA', original: 'https://utfs.io/f/THPX9CeGNWHP8XTnZi1DwNtXcWkpMe1QlGT5bv4SIjuLdP0J' },
  3:  { sura: 'Āl ʿImrān',  url: 'https://utfs.io/f/0fMqDcCMURgc5i8uYCmn6rOlbUt8MGTg0RqzXmHviS1ALZfW', original: 'https://utfs.io/f/THPX9CeGNWHPrXb9dfIQxpZ8KhVH5LnENzy2ObW1lfseMI0J' },
  // Untouched transfer: the uploaded noise-reduced file (…/0fMqDcCMURgc0YJWNuCMURgcJVBwo5u8ZjsYmlIOe1GNXCDL) is
  // all zero bytes from 36,700,160 to 65,798,144, so it falls silent from about 1:42 to 3:03. Re-upload it before switching back.
  4:  { sura: 'Al-Nisāʾ',   url: 'https://utfs.io/f/THPX9CeGNWHP9aJxlAfu0eHjkMoaC4hwRrJZEbPq257Im1Fi' },
  5:  { sura: 'Al-Māʾida',  url: 'https://utfs.io/f/0fMqDcCMURgcmv1YpLbpx3yfQo7ZWG8TwAIcYzMrhUKHRjei', original: 'https://utfs.io/f/THPX9CeGNWHPKDQy3a7PCISGTWrmXiwpyEQtRnuAPY5lcBdb' },
  6:  { sura: 'Al-Anʿām',   url: 'https://utfs.io/f/0fMqDcCMURgcg0rNTdZ5PTRp1LtM4mSX8DbVBKYxzIQWAHFl', original: 'https://utfs.io/f/THPX9CeGNWHPuOttgKN7bwk98PrHLdeUhZXnAvyqof0c63BC' },
  7:  { sura: 'Al-Aʿrāf',   url: 'https://utfs.io/f/0fMqDcCMURgc1pgnBCRJBjgcRLeTAuEyQlXa6FNqvS1fVm3p', original: 'https://utfs.io/f/THPX9CeGNWHPqHd0JyDeBWwAQPZRqHtG2SaJ0XOckK8gbf39' },
  8:  { sura: 'Al-Anfāl',   url: 'https://utfs.io/f/0fMqDcCMURgc1QxXFJBjgcRLeTAuEyQlXa6FNqvS1fVm3psb', original: 'https://utfs.io/f/THPX9CeGNWHPiOmi9d5ahkVHD4egKRxSC1rQdyFuwfXiYAjN' },
  9:  { sura: 'Al-Tawba',   url: 'https://utfs.io/f/0fMqDcCMURgc1knEZPJBjgcRLeTAuEyQlXa6FNqvS1fVm3ps', original: 'https://utfs.io/f/THPX9CeGNWHPkcCunnvbF3V6zmOWPjqeixGRvKXYpcLS5gf9' },
  10: { sura: 'Yūnus',      url: 'https://utfs.io/f/0fMqDcCMURgc1iO8B8JBjgcRLeTAuEyQlXa6FNqvS1fVm3ps', original: 'https://utfs.io/f/THPX9CeGNWHPGnKtoYm36D9dWMzsUBoFtCqSnOp1RTAYbfV0' },
  11: { sura: 'Hūd',        url: 'https://utfs.io/f/0fMqDcCMURgcIlKBwGznbC2Zwg4eh5Bcm3DtNPr7J09IXyRE', original: 'https://utfs.io/f/THPX9CeGNWHPtbbWoLQZad9F6SCrcz8BnOWVZ4DiU5IMNsvj' },
  12: { sura: 'Yūsuf',      url: 'https://utfs.io/f/0fMqDcCMURgc9nD4Esx0HZAigBlp6tMyqcKnbLPveom4OwsS', original: 'https://utfs.io/f/THPX9CeGNWHPcBeuRHLhTriY8VXNf1OJD2LvmKC0qxHsQ96j' },
  13: { sura: 'Al-Raʿd',    url: 'https://utfs.io/f/0fMqDcCMURgcIdnXY9mznbC2Zwg4eh5Bcm3DtNPr7J09IXyR', original: 'https://utfs.io/f/THPX9CeGNWHPAe4nKbV93UpyHCMSiXGWm2Re56A7EPDQaYql' },
  14: { sura: 'Ibrāhīm', url: 'https://utfs.io/f/0fMqDcCMURgc2zPINsuaNR56cbDT1CPXnrivx0UGIjw49KtO', original: 'https://utfs.io/f/THPX9CeGNWHPMLjQtT3vMIg7Ta2DO0P8jlkWoxJs4RVQzfeb' },
  15: { sura: 'Al-Ḥijr',    url: 'https://utfs.io/f/0fMqDcCMURgcjAKo3tpwQdXRCK1ncahLYVlPmOyIbF5g6M4v', original: 'https://utfs.io/f/THPX9CeGNWHPlbVYS9X65sEDXxTQyridmz7KS8p1ONkUVYRv' },
  16: { sura: 'Al-Naḥl',    url: 'https://utfs.io/f/0fMqDcCMURgca18O2RXsg5cEwzfqZnGCtdK8IDHQSUyB9LxR', original: 'https://utfs.io/f/THPX9CeGNWHPZDZ66oJu6BrCvZKh4UxkqDIlo8nJbfiR2Qaz' },
  17: { sura: 'Al-Isrāʾ',   url: 'https://utfs.io/f/0fMqDcCMURgcWHmXuij4NMVvZ6wCqy2QbircseO8gd0aGEun', original: 'https://utfs.io/f/THPX9CeGNWHPqaQUlzDeBWwAQPZRqHtG2SaJ0XOckK8gbf39' },
  18: { sura: 'Al-Kahf', url: 'https://utfs.io/f/0fMqDcCMURgcyRMw4O0Ykw4nE6BSixIOJWtdf0LGMFXej3hg', original: 'https://utfs.io/f/THPX9CeGNWHPaU0ngjllkbgIHAdeWKjZNOi1rscqXhGwx6BE' },
  19: { sura: 'Maryam', url: 'https://utfs.io/f/0fMqDcCMURgcnJMZV4L4miPvTrgLktfZwYp3I6sSlGuR75WC' },
  20: { sura: 'Ṭāhā', url: 'https://utfs.io/f/0fMqDcCMURgcCwCzbCTTP0J2WROGXn4Lpo1MVHuEzyeK9Qi6' },
  21: { sura: 'Al-Anbiyāʾ', url: 'https://utfs.io/f/0fMqDcCMURgcnJxYeGL4miPvTrgLktfZwYp3I6sSlGuR75WC' },
  22: { sura: 'Al-Ḥajj', url: 'https://utfs.io/f/0fMqDcCMURgctDVGXC2qBe1ly6473H0kfVoW2UNwJhpriXLY' },
  23: { sura: 'Al-Muʾminūn', url: 'https://utfs.io/f/0fMqDcCMURgcjzyUi0pwQdXRCK1ncahLYVlPmOyIbF5g6M4v' },
  24: { sura: 'Al-Nūr', url: 'https://utfs.io/f/0fMqDcCMURgcljjX6UrAQHbfvdU0Wq86O53CharTtmlXip24' },
  25: { sura: 'Al-Furqān', url: 'https://utfs.io/f/0fMqDcCMURgcdyT6z2P9fWjs85lHBx4pk2GinYSOTmKQar1z' },
  26: { sura: 'Al-Shuʿarāʾ', url: 'https://utfs.io/f/0fMqDcCMURgc0XdBDECMURgcJVBwo5u8ZjsYmlIOe1GNXCDL' },
  27: { sura: 'Al-Naml', url: 'https://utfs.io/f/0fMqDcCMURgckz3eJDtdC0NKjral9LMQnEORp7BHhcxi64YA' },
  28: { sura: 'Al-Qaṣaṣ', url: 'https://utfs.io/f/0fMqDcCMURgcRxBlJ9fdFxDZJmO5iSN8GtAhkV26coIUHl7j' },
  29: { sura: 'Al-ʿAnkabūt', url: 'https://utfs.io/f/0fMqDcCMURgc8mSepwcq692lndTe1LkWbZcVf4UXwQgoMpAi' },
  30: { sura: 'Al-Rūm', url: 'https://utfs.io/f/0fMqDcCMURgcuEY1a1ljY3mLNgJZ7kd02zPslryMciTKIQOR' },
  31: { sura: 'Luqmān', url: 'https://utfs.io/f/0fMqDcCMURgcuoSLivXljY3mLNgJZ7kd02zPslryMciTKIQO' },
  32: { sura: 'Al-Sajda', url: 'https://utfs.io/f/0fMqDcCMURgc8GoOEycq692lndTe1LkWbZcVf4UXwQgoMpAi' },
  33: { sura: 'Al-Aḥzāb', url: 'https://utfs.io/f/0fMqDcCMURgcF6pPsnI45CrENZV02jwWqDmvIpS8oaAihuMK' },
  34: { sura: 'Sabaʾ', url: 'https://utfs.io/f/0fMqDcCMURgcHWeSQyXQs2SFCPTvdl0LxoNwbYGMyDZI59zp' },
  35: { sura: 'Fāṭir', url: 'https://utfs.io/f/0fMqDcCMURgcuD2IckljY3mLNgJZ7kd02zPslryMciTKIQOR' },
  36: { sura: 'Yā-Sīn', url: 'https://utfs.io/f/0fMqDcCMURgc90MuX4gx0HZAigBlp6tMyqcKnbLPveom4Ows' },
  37: { sura: 'Al-Ṣāffāt', url: 'https://utfs.io/f/0fMqDcCMURgcYjzvOMV1c4pakTtZV5ShIyEr2j7XLbeO8Kwu' },
  38: { sura: 'Ṣād', url: 'https://utfs.io/f/0fMqDcCMURgc5xVuMbmn6rOlbUt8MGTg0RqzXmHviS1ALZfW' },
  39: { sura: 'Al-Zumar', url: 'https://utfs.io/f/0fMqDcCMURgckDY7o7tdC0NKjral9LMQnEORp7BHhcxi64YA' },
  40: { sura: 'Ghāfir', url: 'https://utfs.io/f/0fMqDcCMURgc8CRjHOcq692lndTe1LkWbZcVf4UXwQgoMpAi' },
  41: { sura: 'Fuṣṣilat', url: 'https://utfs.io/f/0fMqDcCMURgcejhBrhN2dH3kqNZxjmQ7b4LopwRnJzTSW8sP' },
  42: { sura: 'Al-Shūrā', url: 'https://utfs.io/f/0fMqDcCMURgcsE8jzzY2nPMTZB6HjYOmzVfEJXbNisowy9dr' },
  43: { sura: 'Al-Zukhruf', url: 'https://utfs.io/f/0fMqDcCMURgcR7MWGVdFxDZJmO5iSN8GtAhkV26coIUHl7js' },
  44: { sura: 'Al-Dukhān', url: 'https://utfs.io/f/0fMqDcCMURgc8RmRk8cq692lndTe1LkWbZcVf4UXwQgoMpAi' },
  45: { sura: 'Al-Jāthiya', url: 'https://utfs.io/f/0fMqDcCMURgcpPiXfZgAdbTnqRIuFmLstHENxjDiva8OQ9cP' },
  46: { sura: 'Al-Aḥqāf', url: 'https://utfs.io/f/0fMqDcCMURgcsek2kaY2nPMTZB6HjYOmzVfEJXbNisowy9dr' },
  47: { sura: 'Muḥammad', url: 'https://utfs.io/f/0fMqDcCMURgc8Tt21Ucq692lndTe1LkWbZcVf4UXwQgoMpAi' },
  48: { sura: 'Al-Fatḥ', url: 'https://utfs.io/f/0fMqDcCMURgcJ8pg1RjMz3DRoBEWdx6HKPXyG8OAFg5lN92h' },
  49: { sura: 'Al-Ḥujurāt', url: 'https://utfs.io/f/0fMqDcCMURgcJ7svqjMz3DRoBEWdx6HKPXyG8OAFg5lN92hQ' },
  50: { sura: 'Qāf', url: 'https://utfs.io/f/0fMqDcCMURgcTAWJzsGnWahE3zsJOt6ScZpmU5Q2Hv0e9LDA' },
  51: { sura: 'Al-Dhāriyāt', url: 'https://utfs.io/f/0fMqDcCMURgcJgI5rttjMz3DRoBEWdx6HKPXyG8OAFg5lN92' },
  52: { sura: 'Al-Ṭūr', url: 'https://utfs.io/f/0fMqDcCMURgc7Ofu5NSzw3qkZbcS1mivKMh6YfTuaNgeDPdL' },
  53: { sura: 'Al-Najm', url: 'https://utfs.io/f/0fMqDcCMURgccGV2q5FIE4Q7dGAuyXciqrVKRLUoO9Wl3ebP' },
  54: { sura: 'Al-Qamar', url: 'https://utfs.io/f/0fMqDcCMURgccDz5xuFIE4Q7dGAuyXciqrVKRLUoO9Wl3ebP' },
  55: { sura: 'Al-Raḥmān', url: 'https://utfs.io/f/0fMqDcCMURgcjRY1ncpwQdXRCK1ncahLYVlPmOyIbF5g6M4v' },
  56: { sura: 'Al-Wāqiʿa', url: 'https://utfs.io/f/0fMqDcCMURgcdOm3YD9fWjs85lHBx4pk2GinYSOTmKQar1zJ' },
  57: { sura: 'Al-Ḥadīd', url: 'https://utfs.io/f/0fMqDcCMURgced7FoJN2dH3kqNZxjmQ7b4LopwRnJzTSW8sP' },
  58: { sura: 'Al-Mujādala', url: 'https://utfs.io/f/0fMqDcCMURgc4agGBBh5luvsXqAIbJOckiLMZPCWfray8gHR' },
  59: { sura: 'Al-Ḥashr', url: 'https://utfs.io/f/0fMqDcCMURgcqANKD9Vr9F8Bm3i0asZuCK6SzxncNQejbXUI' },
  60: { sura: 'Al-Mumtaḥana', url: 'https://utfs.io/f/0fMqDcCMURgcXZOjj0GK7MVLdNi5rfQvy3pAkuWS8TIs9zbR' },
  61: { sura: 'Al-Ṣaff', url: 'https://utfs.io/f/0fMqDcCMURgci6RqerfeQ6FwpPOdBKqTGVhk9fbuRMjJ1XAc' },
  62: { sura: 'Al-Jumuʿa', url: 'https://utfs.io/f/0fMqDcCMURgcIZguGaznbC2Zwg4eh5Bcm3DtNPr7J09IXyRE' },
  63: { sura: 'Al-Munāfiqūn', url: 'https://utfs.io/f/0fMqDcCMURgcheJNFGHLbSJgz69dtpi3xcGBqPmYQ1847hnE' },
  64: { sura: 'Al-Taghābun', url: 'https://utfs.io/f/0fMqDcCMURgceVugc2N2dH3kqNZxjmQ7b4LopwRnJzTSW8sP' },
  65: { sura: 'Al-Ṭalāq', url: 'https://utfs.io/f/0fMqDcCMURgcf2oXPfIejPp9WYsUA1tnMS7FyRb3JIeQru6l' },
  66: { sura: 'Al-Taḥrīm', url: 'https://utfs.io/f/0fMqDcCMURgcUtN2pVzwJs6qXwKh1DMIa39bC2m4NScdWfx0' },
  67: { sura: 'Al-Mulk', url: 'https://utfs.io/f/0fMqDcCMURgcyo7Fvi0Ykw4nE6BSixIOJWtdf0LGMFXej3hg' },
  68: { sura: 'Al-Qalam', url: 'https://utfs.io/f/0fMqDcCMURgc8IbEFLcq692lndTe1LkWbZcVf4UXwQgoMpAi' },
  69: { sura: 'Al-Ḥāqqa', url: 'https://utfs.io/f/0fMqDcCMURgcGw6IWfbOYTGf7Carh1cbiNI8SWPmtjBZzxFs' },
  70: { sura: 'Al-Maʿārij', url: 'https://utfs.io/f/0fMqDcCMURgc90TMes1x0HZAigBlp6tMyqcKnbLPveom4Ows' },
  71: { sura: 'Nūḥ', url: 'https://utfs.io/f/0fMqDcCMURgcj5N9IjpwQdXRCK1ncahLYVlPmOyIbF5g6M4v' },
  72: { sura: 'Al-Jinn', url: 'https://utfs.io/f/0fMqDcCMURgcTAGOthJnWahE3zsJOt6ScZpmU5Q2Hv0e9LDA' },
  73: { sura: 'Al-Muzzammil', url: 'https://utfs.io/f/0fMqDcCMURgcRxAvPgedFxDZJmO5iSN8GtAhkV26coIUHl7j' },
  74: { sura: 'Al-Muddaththir', url: 'https://utfs.io/f/0fMqDcCMURgcIeJuGxznbC2Zwg4eh5Bcm3DtNPr7J09IXyRE' },
  75: { sura: 'Al-Qiyāma', url: 'https://utfs.io/f/0fMqDcCMURgchGLaLZHLbSJgz69dtpi3xcGBqPmYQ1847hnE' },
  76: { sura: 'Al-Insān', url: 'https://utfs.io/f/0fMqDcCMURgcFR98Z5QI45CrENZV02jwWqDmvIpS8oaAihuM' },
  77: { sura: 'Al-Mursalāt', url: 'https://utfs.io/f/0fMqDcCMURgcbWCumxiJ4chCG7OwXreYIgtaE2Plx5uVR9HU' },
  78: { sura: 'Al-Nabaʾ', url: 'https://utfs.io/f/0fMqDcCMURgcwVYveZk34V7NFSQmz9LkerZE1ujbiWYtyD5J' },
  79: { sura: 'Al-Nāziʿāt', url: 'https://utfs.io/f/0fMqDcCMURgcz9dYgcBReiFDA7bRXfdMKypkEw41qBlj5uPN' },
  80: { sura: 'ʿAbasa', url: 'https://utfs.io/f/0fMqDcCMURgcgOkMbhZ5PTRp1LtM4mSX8DbVBKYxzIQWAHFl' },
  81: { sura: 'Al-Takwīr', url: 'https://utfs.io/f/0fMqDcCMURgcd7RSzK9fWjs85lHBx4pk2GinYSOTmKQar1zJ' },
  82: { sura: 'Al-Infiṭār', url: 'https://utfs.io/f/0fMqDcCMURgc4sjMiuh5luvsXqAIbJOckiLMZPCWfray8gHR' },
  83: { sura: 'Al-Muṭaffifīn', url: 'https://utfs.io/f/0fMqDcCMURgcczCSuUzFIE4Q7dGAuyXciqrVKRLUoO9Wl3eb' },
  84: { sura: 'Al-Inshiqāq', url: 'https://utfs.io/f/0fMqDcCMURgcdat2KI9fWjs85lHBx4pk2GinYSOTmKQar1zJ' },
  85: { sura: 'Al-Burūj', url: 'https://utfs.io/f/0fMqDcCMURgcRxPSjYwdFxDZJmO5iSN8GtAhkV26coIUHl7j' },
  86: { sura: 'Al-Ṭāriq', url: 'https://utfs.io/f/0fMqDcCMURgcSffP21ao60djfAZb9Q4t5hwk2HVJniLmDr8U' },
  87: { sura: 'Al-Aʿlā', url: 'https://utfs.io/f/0fMqDcCMURgcDQvEXN6VvI7ZoSXgG4ifyThPFLdUKwjul3m1' },
  88: { sura: 'Al-Ghāshiya', url: 'https://utfs.io/f/0fMqDcCMURgckWe5b1tdC0NKjral9LMQnEORp7BHhcxi64YA' },
  89: { sura: 'Al-Fajr', url: 'https://utfs.io/f/0fMqDcCMURgc2CLV2TuaNR56cbDT1CPXnrivx0UGIjw49KtO' },
  90: { sura: 'Al-Balad', url: 'https://utfs.io/f/0fMqDcCMURgccHKXHRFIE4Q7dGAuyXciqrVKRLUoO9Wl3ebP' },
  91: { sura: 'Al-Shams', url: 'https://utfs.io/f/0fMqDcCMURgcWfvZFa4NMVvZ6wCqy2QbircseO8gd0aGEunH' },
  92: { sura: 'Al-Layl', url: 'https://utfs.io/f/0fMqDcCMURgcXXlvSbGK7MVLdNi5rfQvy3pAkuWS8TIs9zbR' },
  93: { sura: 'Al-Ḍuḥā', url: 'https://utfs.io/f/0fMqDcCMURgc8IdNd3Hcq692lndTe1LkWbZcVf4UXwQgoMpA' },
  94: { sura: 'Al-Sharḥ', url: 'https://utfs.io/f/0fMqDcCMURgctwpxcHqBe1ly6473H0kfVoW2UNwJhpriXLYP' },
  95: { sura: 'Al-Tīn', url: 'https://utfs.io/f/0fMqDcCMURgcTz7BKMnWahE3zsJOt6ScZpmU5Q2Hv0e9LDAI' },
  96: { sura: 'Al-ʿAlaq', url: 'https://utfs.io/f/0fMqDcCMURgcjQcf3EpwQdXRCK1ncahLYVlPmOyIbF5g6M4v' },
  97: { sura: 'Al-Qadr', url: 'https://utfs.io/f/0fMqDcCMURgcRFkeI7dFxDZJmO5iSN8GtAhkV26coIUHl7js' },
  98: { sura: 'Al-Bayyina', url: 'https://utfs.io/f/0fMqDcCMURgcFoOfFWI45CrENZV02jwWqDmvIpS8oaAihuMK' },
  99: { sura: 'Al-Zalzala', url: 'https://utfs.io/f/0fMqDcCMURgcYjcthrm1c4pakTtZV5ShIyEr2j7XLbeO8Kwu' },
  100:{ sura: 'Al-ʿĀdiyāt', url: 'https://utfs.io/f/0fMqDcCMURgczB3OYXReiFDA7bRXfdMKypkEw41qBlj5uPNt' },
  101:{ sura: 'Al-Qāriʿa', url: 'https://utfs.io/f/0fMqDcCMURgcnvADQrlL4miPvTrgLktfZwYp3I6sSlGuR75W' },
  102:{ sura: 'Al-Takāthur', url: 'https://utfs.io/f/0fMqDcCMURgcX27u4kGK7MVLdNi5rfQvy3pAkuWS8TIs9zbR' },
  103:{ sura: 'Al-ʿAṣr', url: 'https://utfs.io/f/0fMqDcCMURgcrNNdLwoKQIC571FbMujyXisLoH8h4EwURT96' },
  104:{ sura: 'Al-Humaza', url: 'https://utfs.io/f/0fMqDcCMURgc2IfH38uaNR56cbDT1CPXnrivx0UGIjw49KtO' },
  105:{ sura: 'Al-Fīl', url: 'https://utfs.io/f/0fMqDcCMURgcnTSIUkL4miPvTrgLktfZwYp3I6sSlGuR75WC' },
  106:{ sura: 'Quraysh', url: 'https://utfs.io/f/0fMqDcCMURgcsvGamyY2nPMTZB6HjYOmzVfEJXbNisowy9dr' },
  107:{ sura: 'Al-Māʿūn', url: 'https://utfs.io/f/0fMqDcCMURgckVeuMIhtdC0NKjral9LMQnEORp7BHhcxi64Y' },
  108:{ sura: 'Al-Kawthar', url: 'https://utfs.io/f/0fMqDcCMURgcf2QpHu5ejPp9WYsUA1tnMS7FyRb3JIeQru6l' },
  109:{ sura: 'Al-Kāfirūn', url: 'https://utfs.io/f/0fMqDcCMURgciJaBh9feQ6FwpPOdBKqTGVhk9fbuRMjJ1XAc' },
  110:{ sura: 'Al-Naṣr', url: 'https://utfs.io/f/0fMqDcCMURgc0rqQJvCMURgcJVBwo5u8ZjsYmlIOe1GNXCDL' },
  111:{ sura: 'Al-Masad', url: 'https://utfs.io/f/0fMqDcCMURgcYrkP8y1c4pakTtZV5ShIyEr2j7XLbeO8KwuJ' },
  112:{ sura: 'Al-Ikhlāṣ', url: 'https://utfs.io/f/0fMqDcCMURgcbqkMXkiJ4chCG7OwXreYIgtaE2Plx5uVR9HU' },
  113:{ sura: 'Al-Falaq', url: 'https://utfs.io/f/0fMqDcCMURgcjXBR8ZpwQdXRCK1ncahLYVlPmOyIbF5g6M4v' },
  114:{ sura: 'Al-Nās', url: 'https://utfs.io/f/0fMqDcCMURgcLBMIBU0AqYUh3kxd0tmOPwJvfM7XIWiFsKGB' },
};

// Lesson → primary sūrah number
export const LESSON_SURA: Record<number, number> = {
  1:1, 2:2, 3:2, 4:2, 5:2, 6:2, 7:2, 8:3, 9:3, 10:3,
  11:4, 12:4, 13:4, 14:5, 15:5, 16:6, 17:6, 18:7, 19:7,
  20:7, 21:8, 22:9, 23:9, 24:10, 25:11, 26:11, 27:12,
  28:13, 29:15, 30:16,
  31:18, 32:19, 33:20, 34:21, 35:23, 36:24, 37:26, 38:27, 39:29, 40:31, 41:33, 42:35, 43:37, 44:40, 45:41, 46:44, 47:48, 48:51, 49:55, 50:58, 51:62, 52:67, 53:72, 54:78, 55:87, 56:112,
};

interface LessonAudioBarProps {
  lessonId: number;
  /** Seconds into the recording where each paragraph (by paraIndex) begins. */
  starts?: Record<string, number>;
}

const fmt = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;

// The recording, always on the bar above the lesson. Where a lesson has
// paragraph timings (src/data/audioTimings.json) the bar also tells the reader
// which passage is being heard, turns the page with it, and can start from the
// passage on screen. BookReader listens for 'lesson-audio-para'.
export default function LessonAudioBar({ lessonId, starts }: LessonAudioBarProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [cur, setCur] = useState(0);
  const [dur, setDur] = useState(0);
  const [heard, setHeard] = useState<number | null>(null);
  const lastPara = useRef<number | null>(null);
  const raf = useRef(0);
  // The read-along (reader/ReadAlong.tsx) asks to play from a word, or to pause.
  useEffect(() => {
    const onSeek = (e: Event) => { const el = audioRef.current; if (!el) return; el.currentTime = (e as CustomEvent<number>).detail; el.play().catch(() => {}); };
    const onPause = () => audioRef.current?.pause();
    window.addEventListener('lesson-audio-seek', onSeek);
    window.addEventListener('lesson-audio-pause', onPause);
    return () => { window.removeEventListener('lesson-audio-seek', onSeek); window.removeEventListener('lesson-audio-pause', onPause); cancelAnimationFrame(raf.current); };
  }, []);

  const timeline = useMemo(() => Object.entries(starts || {})
    .map(([n, t]) => [Number(n), t] as [number, number]).sort((a, b) => a[1] - b[1]), [starts]);

  const suraNum = LESSON_SURA[lessonId];
  const audio = suraNum ? AUDIO_MAP[suraNum] : null;
  if (!audio) {
    // No recording for this lesson: no row. A bar that only says so is
    // a line of chrome above the text with nothing to press.
    return null;
  }

  const announce = (n: number, jump = false) =>
    window.dispatchEvent(new CustomEvent('lesson-audio-para', { detail: { n, jump } }));

  const onTime = () => {
    const el = audioRef.current; if (!el) return;
    const now = el.currentTime;
    setCur(c => (Math.floor(c) === Math.floor(now) ? c : now));
    window.dispatchEvent(new CustomEvent('lesson-audio-time', { detail: now }));
    if (!timeline.length) return;
    let n: number | null = null;
    for (const [p, t] of timeline) { if (t <= el.currentTime) n = p; else break; }
    if (n !== null && n !== lastPara.current) { lastPara.current = n; setHeard(n); announce(n); }
  };

  const toggle = () => {
    const el = audioRef.current; if (!el) return;
    if (el.paused) el.play().catch(() => {}); else el.pause();
  };

  // Start at the passage at the top of the screen, or the nearest timed one before it.
  const fromHere = () => {
    const el = audioRef.current; if (!el || !timeline.length) return;
    let n: number | null = null;
    for (const a of Array.from(document.querySelectorAll<HTMLElement>('[id^="ar-para-"]'))) {
      const box = (a.closest('article') || a).getBoundingClientRect();
      if (box.bottom > 90) { n = Number(a.id.slice(8)); break; }
    }
    let t = timeline[0][1];
    if (n !== null) for (const [p, s] of [...timeline].sort((x, y) => x[0] - y[0])) { if (p <= n) t = s; else break; }
    el.currentTime = t;
    lastPara.current = null;
    el.play().catch(() => {});
  };

  const btn: CSSProperties = { color: '#8a6d1f', background: 'none', border: 0, padding: '8px 6px', cursor: 'pointer', whiteSpace: 'nowrap' };

  return (
    <div dir="ltr" className="flex items-center gap-1 px-2 font-english text-xs"
      style={{ borderBottom: '1px solid rgba(13,31,10,0.1)', minWidth: 0 }}>
      <button type="button" onClick={toggle} style={{ ...btn, fontSize: 14 }}
        aria-label={playing ? 'Pause the recording' : 'Play the recording'}
        title={`Shaykh Ibrāhīm Niasse · Arabic tafsīr · Sūrat ${audio.sura}`}>
        {playing ? '❚❚' : '▶'}
      </button>
      <span style={{ color: 'rgba(13,31,10,0.6)', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
        {fmt(cur)}{dur ? ` / ${fmt(dur)}` : ''}
      </span>
      <input type="range" min={0} max={dur || 1} step={1} value={Math.min(cur, dur || 1)}
        onChange={e => { const el = audioRef.current; if (el) { el.currentTime = Number(e.target.value); setCur(el.currentTime); } }}
        aria-label="Position in the recording" style={{ flex: 1, minWidth: 40, accentColor: '#8a6d1f' }} />
      {timeline.length > 0 && (
        <button type="button" onClick={fromHere} style={btn} title="Play from the passage on screen">From here</button>
      )}
      {heard !== null && (
        <button type="button" onClick={() => announce(heard, true)} style={btn} title="Go to the passage being read">¶ {heard + 1}</button>
      )}
      <audio ref={audioRef} src={audio.url} preload="none"
        onTimeUpdate={onTime} onLoadedMetadata={e => setDur(e.currentTarget.duration || 0)}
        onPlay={() => { setPlaying(true); cancelAnimationFrame(raf.current); const loop = () => { onTime(); raf.current = requestAnimationFrame(loop); }; loop(); }}
        onPause={() => { setPlaying(false); cancelAnimationFrame(raf.current); }} onEnded={() => { setPlaying(false); cancelAnimationFrame(raf.current); }} />
    </div>
  );
}
