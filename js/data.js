/* Checkout-Daten.
 * Quelle der empfohlenen Wege: dartcoach.de/dart-checkout (erster Weg = empfohlen, Rest = Alternativen).
 * Notation: S = Single, D = Doppel, T = Triple, S25 = Single-Bull (25), D25 = Bull (50).
 */
window.FD = window.FD || {};

FD.ROUTE_TEXT = `
2: D1
3: S1 D1
4: D2
5: S1 D2
6: D3 | S2 D2
7: S3 D2
8: D4
9: S1 D4
10: D5 | S2 D4
11: S3 D4
12: D6
13: S5 D4
14: D7 | S6 D4
15: S7 D4
16: D8
17: S1 D8 | S9 D4
18: D9
19: S3 D8 | S11 D4
20: D10
21: S5 D8 | S13 D4
22: D11
23: S7 D8
24: D12
25: S9 D8
26: D13
27: S11 D8 | S7 D10 | S19 D4
28: D14
29: S13 D8
30: D15
31: S15 D8 | S19 D6
32: D16
33: S1 D16 | S17 D8
34: D17
35: S3 D16
36: D18
37: S5 D16
38: D19 | S6 D16 | S10 D14
39: S7 D16 | S19 D10
40: D20
41: S9 D16 | S1 D20
42: S10 D16 | S2 D20
43: S11 D16 | S3 D20
44: S12 D16 | S4 D20
45: S13 D16 | S5 D20
46: S14 D16 | S6 D20 | S10 D18
47: S15 D16 | S7 D20
48: S16 D16 | S8 D20
49: S9 D20 | S17 D16
50: S18 D16 | S10 D20 | D25
51: S19 D16 | S11 D20
52: S20 D16 | S12 D20
53: S13 D20
54: S14 D20
55: S15 D20
56: S16 D20 | T16 D4
57: S17 D20
58: S18 D20
59: S19 D20
60: S20 D20
61: T15 D8 | T11 D14
62: T10 D16 | T12 D13
63: T13 D12
64: T16 D8 | T8 D20 | T14 D11
65: T11 D16 | S25 D20 | T15 D10
66: T10 D18 | T18 D6 | T16 D9
67: T17 D8
68: T20 D4 | T18 D7
69: T15 D12 | T19 D6
70: T18 D8 | T20 D5
71: T13 D16
72: T16 D12
73: T19 D8 | T17 D11
74: T14 D16
75: T17 D12
76: T20 D8
77: T19 D10
78: T18 D12
79: T19 D11 | T13 D20
80: T20 D10 | T16 D16
81: T19 D12 | T15 D18
82: T14 D20 | T18 D14 | D25 D16
83: T17 D16
84: T20 D12 | T16 D18
85: T15 D20
86: T18 D16
87: T17 D18
88: T20 D14 | T16 D20
89: T19 D16
90: T20 D15 | T18 D18
91: T17 D20
92: T20 D16
93: T19 D18
94: T18 D20
95: T19 D19
96: T20 D18
97: T19 D20
98: T20 D19
99: T19 S10 D16
100: T20 D20
101: T20 S9 D16
102: T20 S10 D16
103: T19 S14 D16
104: T18 S18 D16 | T19 S15 D16
105: T20 S13 D16
106: T20 S14 D16
107: T19 S18 D16
108: T20 S16 D16 | T18 S14 D20
109: T20 S9 D20 | T19 S20 D16
110: T20 S10 D20 | T20 D25
111: T20 S11 D20 | T19 S14 D20
112: T20 S12 D20
113: T19 S16 D20
114: T20 S14 D20
115: T20 S15 D20 | T19 S18 D20
116: T20 S16 D20 | T19 S19 D20
117: T20 S17 D20
118: T20 S18 D20
119: T19 T12 D13
120: T20 S20 D20
121: T20 T11 D14 | T17 T20 D5 | D25 T13 D16
122: T18 T18 D7 | T15 T15 D16 | D25 T16 D12
123: T19 T16 D9 | D25 T19 D8 | T16 T17 D12
124: T20 T16 D8
125: D25 T17 D12 | T15 T16 D16
126: T19 T19 D6 | T16 T18 D12
127: T20 T17 D8
128: T18 T14 D16 | T18 T18 D10
129: T19 T16 D12 | D19 T17 D20
130: T20 T20 D5 | T20 T10 D20
131: T20 T13 D16 | T17 T16 D16
132: D25 T14 D20 | T18 T18 D12 | T20 T16 D12
133: T20 T11 D20 | T20 T19 D8
134: T20 T14 D16 | T18 T16 D16
135: D25 T15 D20 | T20 T17 D12
136: T20 T20 D8 | T16 T16 D20 | T18 T18 D14
137: T20 T15 D16 | T19 T16 D16 | T18 T17 D16
138: T20 T18 D12 | T19 T19 D12 | T18 T16 D18
139: T19 T14 D20 | D25 T19 D16 | T20 T13 D20
140: T20 T20 D10 | T18 T18 D16
141: T20 T19 D12 | T19 T16 D18 | T18 T17 D18
142: T18 T20 D14 | T17 T17 D20 | T20 T14 D20
143: T20 T17 D16 | T19 T18 D16
144: T20 T20 D12 | T19 T17 D18
145: T19 T20 D14 | T20 T15 D20 | T18 T17 D20
146: T19 T19 D16 | T20 T18 D16 | D25 T20 D18
147: T20 T17 D18 | T19 T18 D18
148: T20 T16 D20 | T18 T18 D20
149: T20 T19 D16
150: T20 T18 D18 | T19 T19 D18
151: T20 T17 D20 | T19 T18 D20
152: T20 T20 D16 | T19 T19 D19
153: T20 T19 D18
154: T20 T18 D20 | T19 T19 D20
155: T20 T19 D19
156: T20 T20 D18
157: T20 T19 D20
158: T20 T20 D19
160: T20 T20 D20
161: T20 T17 D25 | T19 T18 D25
164: T20 T18 D25 | T19 T19 D25
167: T20 T19 D25
170: T20 T20 D25
`;

FD.BOGEYS = [159, 162, 163, 165, 166, 168, 169];

FD.NOTES = {
  6: 'D3 ist unbeliebt – viele stellen sich mit S2 lieber auf D2.',
  7: 'Nicht S1 D3 spielen: D2 ist das deutlich bessere Doppel.',
  10: 'Meist direkt auf D5 – oder mit S2 auf D4 stellen.',
  14: 'Meist direkt auf D7 – oder mit S6 auf D4 stellen.',
  17: 'S9 D4 ist sicher: Nachbarn 12 und 14 lassen auch noch ein Doppel. Ein Fehlwurf von S1 in die 20 überwirft.',
  21: 'Vorsicht bei S5: ein Fehlwurf in die 20 überwirft.',
  27: 'Unsicher? Zwischen 7 und 19 zielen – beide lassen ein Doppel (D10 / D4).',
  31: 'S19 D6: auch die Nachbarn 7 und 3 lassen ein gerades Doppel.',
  38: 'Direkt D19 – oder zwischen 10 und 6 zielen: S10 lässt D14, S6 lässt D16.',
  39: 'Zwischen 7 und 19 zielen: S7 lässt D16, S19 lässt D10.',
  48: 'Achtung: T16 (48) lässt 0 ohne Doppel = überworfen. S8 D20 ist sicherer.',
  49: 'S9 statt S17: T17 (51) würde überwerfen, T9 lässt immerhin 22 (D11).',
  50: 'Nicht direkt aufs Bull zielen, wenn es nicht sein muss.',
  52: 'Mit S12 kann man auch T12 treffen: dann bleibt 16 (D8).',
  56: 'T16 lässt D4 – die Single 16 lässt D20.',
  60: 'Hoch in die 20 zielen: T20 wäre Rest 0 ohne Doppel = überworfen.',
  68: 'Fehlwurf S20 lässt 48 (S16 D16).',
  79: 'D11 ist ungewöhnlich, aber nur T19 hält dich nach dem 1. Dart unter 61.',
  82: 'Bull D16 nur, wenn du die Single-Bull zuverlässig triffst.',
  88: 'T16 D20 ist beliebt, aber S16 lässt 72 – T20 lässt bei S20 noch 68.',
  90: 'Mit nur 2 Darts ist T18 D18 besser.',
  95: 'Einziger 2-Dart-Weg.',
  99: 'Die einzige zweistellige Zahl, die nicht mit 2 Darts geht.',
  113: 'Sehr sicher: auch die Nachbarn 3 und 7 lassen ein 2-Dart-Finish.',
  119: 'Geht nicht mit Triple-Single-Doppel. Trifft man nur S12, bleibt das Bull.',
  120: 'Das „Shanghai-Finish“ (Single, Triple, Doppel der 20).',
  123: 'T19 statt T20: S20 ließe 103 (kein 2-Dart-Finish), S19 lässt 104 (T18 Bull).',
  127: 'Der beste Rest im Bereich 121–135.',
  149: 'Der einzige sinnvolle Weg.',
  170: '„Big Fish“ – das höchste Finish.',
};

/* Doppel-Qualität nach dartcoach: wie oft lässt sich die Zahl halbieren und bleibt gerade? */
FD.DOUBLE_RANK = {
  16: 4, 8: 3, 20: 2, 12: 2, 4: 2, 18: 1, 14: 1, 10: 1, 6: 1, 2: 1,
};

FD.TIPS = [
  {
    title: 'Grundregeln',
    items: [
      'Double-Out: Der letzte Dart muss ein <b>Doppel</b> treffen (das Bull zählt als Doppel 25 = 50).',
      '<b>Überworfen (Bust):</b> Rest unter 0, Rest genau 1 oder Rest 0 ohne Doppel → die ganze Aufnahme zählt nicht.',
      'Höchstes Finish: <b>170</b> (T20 T20 Bull). Mit 2 Darts geht maximal 110 (T20 Bull), mit 1 Dart maximal 50 (Bull).',
      '<b>Bogey-Zahlen</b> – nicht mit 3 Darts checkbar: <b>159, 162, 163, 165, 166, 168, 169</b>. Dort nie hinstellen!',
    ],
  },
  {
    title: 'Gerade & ungerade',
    items: [
      'Gerader Rest bis 40: direkt aufs Doppel – <b>Rest ÷ 2</b>. 32 → D16, 40 → D20, 24 → D12.',
      'Ungerader Rest: erst eine <b>ungerade Zahl</b> treffen. Ungerade − ungerade = gerade. 37 − 5 = 32 → D16.',
      'Für Triples gilt dasselbe: <b>ungerader Rest → ungerades Triple</b> (T19, T17, T15), <b>gerader Rest → gerades Triple</b> (T20, T18, T16). Beispiel 77: T19 (57) → 20 → D10.',
      'Merke: Ein ungerader Rest kann <b>nie</b> mit nur einem Dart beendet werden.',
    ],
  },
  {
    title: 'Lieblingsdoppel',
    items: [
      '<b>D16 (32)</b> ist das beste Doppel: trifft man nur die Single 16, bleibt D8 → dann D4 → D2 → D1. Viermal halbierbar!',
      '<b>D20 (40)</b>: Single 20 lässt D10, dann D5. Beliebt, weil man ohnehin auf die 20 wirft.',
      'Reihenfolge nach Halbierbarkeit: <b>D16</b> › D8 › D20 = D12 = D4 › D18, D14, D10, D6, D2 › ungerade Doppel.',
      'Ungerade Doppel (D19, D17, …) meiden, wo es geht: eine Single lässt einen ungeraden Rest.',
      'Rückwärts denken: <b>Welches Doppel will ich am Ende?</b> Dann Rest − 32 (oder − 40) = das, was die Darts davor treffen müssen.',
    ],
  },
  {
    title: 'Kopfrechen-Tricks',
    items: [
      '<b>Triples über die 60 rechnen:</b> T(n) = 60 − 3 × (20 − n). T19 = 60 − 3 = 57, T18 = 60 − 6 = 54, T17 = 51, T16 = 48, T15 = 45.',
      '<b>Krumme Zahlen runden:</b> 137 − 57 = 137 − 60 + 3 = 80. Statt − 45 lieber − 50 + 5.',
      '<b>Zehner zuerst, dann Einer:</b> 261 − 85 = 261 − 80 − 5 = 181 − 5 = 176.',
      '<b>Nach jedem Dart</b> den Rest neu sagen (leise im Kopf), nicht erst nach drei Darts alles zusammenrechnen.',
      '<b>2-Dart-Formel:</b> Rest − 40 durch 3 teilbar? Dann Triple + D20 (z. B. 85 − 40 = 45 = T15). Sonst Rest − 32 → Triple + D16 (89 − 32 = 57 = T19). Sonst Rest − 60 → T20 + Doppel (76 − 60 = 16 = D8).',
      '<b>Typische Aufnahmen auswendig</b>: 26 (20+5+1), 41 (20+20+1), 45 (20+20+5), 60, 81 (T20+20+1), 85 (T20+20+5), 100, 140, 180.',
      '<b>Ab 501:</b> 501 − 60 = 441, − 81 = 420, − 85 = 416, − 100 = 401, − 140 = 361, − 180 = 321.',
    ],
  },
  {
    title: 'Sicherer Weg statt kürzester Weg',
    items: [
      '<b>Fehlwurf einplanen:</b> Wähle den ersten Dart so, dass auch die Single noch ein Finish lässt. 123: T19 statt T20, denn S20 ließe 103 (mit 2 Darts unmöglich), S19 lässt 104.',
      '<b>Nicht ins Überwerfen zielen:</b> Bei 41–60 eine Single wählen, deren Triple nicht überwirft. 49: S9 D20 statt S17 D16 (T17 = 51 &gt; 49).',
      '<b>Zwischen zwei Zahlen zielen</b>, wenn beide passen: 38 → zwischen 10 und 6; 39 → zwischen 7 und 19.',
      '<b>Nachbarn kennen:</b> 20 liegt zwischen 5 und 1, 19 zwischen 7 und 3, 16 zwischen 8 und 7. Bei 19 sind Fehlwürfe oft harmloser.',
      'Über 170 oder bei Bogeys: mit der Aufnahme <b>auf ein gutes Finish stellen</b> (z. B. 32, 40, 50 oder unter 100).',
      '<b>Immer den gleichen Weg</b> pro Rest werfen – dann musst du nicht jedes Mal neu rechnen und behältst deinen Rhythmus.',
    ],
  },
  {
    title: 'Training',
    items: [
      'Lerne alle Finishes bis 100 auswendig – die bringen im Spiel am meisten.',
      'Mindestens ein Drittel des Trainings auf Doppel werfen (Around the Clock auf Doppel, Bob’s 27).',
      '„121-Spiel“: 9 Darts, um 121 zu checken; schaffst du es, geht’s mit 122 weiter.',
      'Hier in der App: erst Multiple Choice, dann Eingabe ohne Hilfe, dann die Leg-Simulation mit Fehlwürfen.',
    ],
  },
];
