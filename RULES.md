# Rules

All rules the app calculates with. Checked on **2026-12-31** against the GSO version valid from **01.08.2026**.
If this file and the GSO disagree, the GSO wins. The IDs are used in `src/rules/` and in "Wie wird das berechnet?".

**Sources**
- GSO: `https://www.gesetze-bayern.de/Content/Document/BayGSO-<§>`.
  Annex addresses are offset: Anlage 3 = `ANL_3`, 4 = `ANL_4`, 5 = `ANL_6`, 10 = `ANL_17`, 12 = `ANL_21`, 13 = `ANL_23`.
- KM: ministry site `https://www.gymnasiale-oberstufe.bayern.de` (pages dated 17.11.2025 to 13.10.2026), with `Einbringungsbeispiele.pdf` and `wichtige_voraussetzungen.pdf`.

## Courses
| ID | Rule | Source |
|---|---|---|
| B1 | Four half-years each: Deutsch, Mathematik, Geschichte, Religionslehre/Ethik, Sport, one continued foreign language, one of Physik/Chemie/Biologie, one of Kunst/Musik. | § 19 Abs. 1 S. 1–2 |
| B2 | Also four half-years: another science, Informatik, late-start Informatik, or another foreign language. | § 19 Abs. 1 S. 3 |
| B3 | With a Vertiefungskurs Deutsch in grade 12, the second continued language may end after grade 12. With a Vertiefungskurs Mathematik, the second science or Informatik may. A late-start language must be taken for all four half-years. | § 19 Abs. 1 S. 4–5, Abs. 3; Anlage 5 fn. 2 |
| B4 | Grade 12: Politik und Gesellschaft, plus Geographie or Wirtschaft und Recht. One of the subjects taken continues in grade 13. | § 19 Abs. 1 S. 6 |
| B5 | The Leistungsfach is taken for four half-years. Not possible: Deutsch, Mathematik, late-start subjects, Lehrplanalternativen, Zusatzangebot. | § 19 Abs. 1 S. 8–9; § 48 Abs. 1 Nr. 2 |
| B6 | At least 126 weekly half-year hours, or 124 with a Vertiefungskurs as Wahlpflichtfach. | § 44 Abs. 2 Nr. 5; Anlage 5 |
| B7 | A half-year result of 0 points: the course counts as not taken for that whole school year. Neither of its two results can be used. | § 19 Abs. 9; § 53 Abs. 2 S. 2 |
| B8 | Permanent Sport exemption because of a disability: no replacement subject is needed. For temporary exemption see **O3**. | § 19 Abs. 8 |

## Half-year results
| ID | Rule | Source |
|---|---|---|
| H1 | Average of the Schulaufgabe and the average of the kleine Leistungsnachweise (1:1), rounded. No rounding up to 1. See **O1**. | § 29 Abs. 2 S. 2, 5 |
| H2 | Kleine Leistungsnachweise are weighted "angemessen". The app starts with equal weights, which users can change. | § 29 Abs. 2 S. 6; § 28 Abs. 1 S. 2 |
| H3 | 13/2 in gA subjects: kleine Leistungsnachweise only. | § 29 Abs. 2 S. 3 |
| H4 | W-Seminar 12/1 and 12/2: kleine Leistungsnachweise only. | § 29 Abs. 2 S. 4 |
| H5 | Leistungsfach Kunst: average of Schulaufgabe, künstlerisches Projekt and kleine Leistungsnachweise. | § 29 Abs. 3 |
| H6 | Leistungsfach Musik: average of Schulaufgabe, praktische Prüfung and kleine Leistungsnachweise. | § 29 Abs. 4 |
| H7 | Sport: (2 × practical average + average of kleine Leistungsnachweise) / 3. | § 29 Abs. 5 S. 1 |
| H8 | Leistungsfach Sport: average of the Sport result (H7) and Sporttheorie (calculated as in H1). | § 29 Abs. 5 S. 2 |
| H9 | Seminararbeit: (2 × paper + Prüfungsgespräch) × 2/3, rounded, max. 30. Counts as two half-year results. | § 29 Abs. 6; Anlage 10 fn. 9 |

## Block I
| ID | Rule | Source |
|---|---|---|
| E1 | 40 half-year results, max. 600 points. | § 53 Abs. 1, 2 |
| E2 | Deutsch, Mathematik and every Abitur subject: all 4 results. | § 53 Abs. 2 Nr. 1 |
| E3 | Other subjects compulsory for four half-years: 3 results. Sport: none. | § 53 Abs. 2 Nr. 2 a |
| E4 | At least 4 results each from the foreign languages and from the sciences, so 4 from an only language or science. Informatik is not a science. | § 53 Abs. 2; Anlage 10 fn. 1, 2, 5 |
| E5 | PuG and Geographie/WR: 1 each, plus 2 more from the one continued in grade 13. Taken from compulsory half-years. | Anlage 10 fn. 3 |
| E6 | Vertiefungskurs as Wahlpflichtfach: 3 results from the four grade 12 half-years of the Vertiefungskurs and the subject dropped, at least 1 from the Vertiefungskurs. | Anlage 10 fn. 6 |
| E7 | W-Seminar: 12/1 and 12/2. Seminararbeit: worth 2 results. | § 53 Abs. 2 Nr. 3–4 |
| E8 | Remaining places are free. Max. 3 from Sport unless it is an Abitur subject. Max. 3 per Zusatzangebot subject, except Wirtschaftsinformatik and Sozialwissenschaftliche Arbeitsfelder. | Anlage 10 fn. 10; KM |
| E9 | Optionsregel, once: replace one mandatory result with one from another subject, or remove one if there would otherwise be 41. Only in subjects compulsory for four half-years. Not in Abitur subjects, Deutsch, Mathematik, or the only language or science. E4 still applies. | Anlage 10 fn. 1; KM "Optionsregel" |
| E10 | Combinations with 42 or more mandatory results are not allowed. | § 17 Abs. 4; KM "Abiturfächerwahl" |

## Exams
| ID | Rule | Source |
|---|---|---|
| P1 | Five subjects: Deutsch, Mathematik, Leistungsfach and two more. At least one continued foreign language or science, at least one social-science (GPR) subject, all three Aufgabenfelder covered. | § 48 Abs. 1; § 44 Abs. 2 Nr. 1 |
| P2 | Deutsch can be replaced by two continued foreign languages, one of them the Leistungsfach. | § 48 Abs. 1 S. 5 |
| P3 | Mathematik can be replaced by two sciences, or one science and Informatik, one of them the Leistungsfach. A foreign language exam is then compulsory. See **O5**. | § 48 Abs. 1 S. 5–6 |
| P4 | Three written and two oral exams. At least two eA subjects are written. | § 48 Abs. 2 |
| P5 | Kunst and Musik: written only as Leistungsfach, otherwise oral. Sport: only as Leistungsfach. Oral only: late-start subjects, Wirtschaftsinformatik, Sozialwissenschaftliche Arbeitsfelder, Biophysik, Geologie. | § 48 Abs. 1 Nr. 1–5 |
| P6 | Abitur subjects are taken in all four half-years. | § 19 Abs. 2 |
| P7 | Exam result: points × 4. | § 52 Abs. 1 |
| P8 | With Zusatzprüfung in a written subject: (2s + m) / 3 × 4, rounded. | § 52 Abs. 1; Anlage 12 |
| P9 | Musik and Sport as Leistungsfach: (theory + practical) × 2. | § 52 Abs. 2 Nr. 1 |
| P10 | The same with Zusatzprüfung: ((theory + practical) × 4 + Zusatzprüfung × 4) / 3. See **O2**. | § 52 Abs. 2 Nr. 2 |

## Admission
| ID | Rule | Source |
|---|---|---|
| Z1 | Deutsch, Mathematik and Leistungsfach: at least 48 points together. | § 44 Abs. 2 Nr. 2 |
| Z2 | The five Abitur subjects: at least 100 points together. | § 44 Abs. 2 Nr. 2 |
| Z3 | The 40 results: at least 200 points. | § 44 Abs. 2 Nr. 3 |
| Z4 | At least 32 results with 5+ points. A Seminararbeit with 9+ points counts as two of them. | § 44 Abs. 2 Nr. 3; KM |
| Z5 | Every result used has at least 1 point. | § 44 Abs. 2 Nr. 4 |
| Z6 | Neither the Seminararbeit nor the Prüfungsgespräch has 0 points. | § 44 Abs. 2 Nr. 6 |

## Passing and final grade
| ID | Rule | Source |
|---|---|---|
| A1 | No exam result below 4 points (× 4 value). | § 54 Abs. 1 Nr. 3 |
| A2 | At least 100 points in the exams. | § 54 Abs. 1 Nr. 4 |
| A3 | At least 20 points in three or more subjects, including Deutsch, Mathematik or the Leistungsfach. | § 54 Abs. 1 Nr. 5 |
| A4 | Three core subjects: at least 40 points together, and only one below 16. Normally Deutsch, Mathematik and a language or science. If Deutsch is replaced: Mathematik, Leistungsfach and another language or a science. If Mathematik is replaced: Deutsch, Leistungsfach and a language or another science. | § 54 Abs. 1 Nr. 6 |
| A5 | Per Aufgabenfeld, only one result below 16 points. See **O4**. | § 54 Abs. 1 Nr. 7 |
| A6 | At least 300 points overall. | § 54 Abs. 1 Nr. 8 |
| N1 | Grade = 17/3 − points/180, cut off after one decimal, at best 1.0. Matches the Anlage 13 table (823 = 1.0, 300 = 4.0). | § 54 Abs. 2; Anlage 13 |

## OPEN
To be confirmed by an Oberstufenkoordinator before the app is shared widely.

| ID | Unclear | What the app does |
|---|---|---|
| O1 | § 29 says "gerundet" but does not define x.5. | Rounds x.5 up; anything below 1 stays 0. |
| O2 | § 52 Abs. 2 Nr. 2 divides by three without a rounding rule. | Rounds as in Anlage 12. |
| O3 | § 19 Abs. 8 S. 2 and S. 3 differ on whether a temporary Sport exemption needs a replacement subject. | Accepts an exemption in saved data without asking for a replacement subject. The interface does not offer the exemption at present. |
| O4 | Anlage 3 gives Sport no Aufgabenfeld. | Leaves Sport out of A5. |
| O5 | § 48 Abs. 1 S. 6 says "Fremdsprache", not "fortgeführte Fremdsprache". | Accepts a late-start language when Mathematik is replaced. |

## Not supported
AbiBac, repeating a year (§§ 37, 58), Kolleg, Abendgymnasium, other states, and individual decisions by the school or the Ministerialbeauftragte.
