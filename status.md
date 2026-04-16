# Latin Course — Build Status

## Infrastructure
- [x] styles/main.css (with Classical/Ecclesiastical callout card styles + dialect-compare grid)
- [x] site-nav.js (16-lesson nav, dark mode, quiz logic, footer)
- [x] index.html (course homepage with 16-lesson grid)
- [ ] favicon.png (copy from French project)
- [ ] favicon.ico (copy from French project)

## Lessons (16 total)
- [x] 1. latin_alphabet_pronunciation.html
- [x] 2. latin_nouns_cases.html
- [x] 3. latin_first_second_declension.html
- [x] 4. latin_third_fourth_fifth_declension.html
- [x] 5. latin_adjectives.html
- [x] 6. latin_verbs_present.html
- [x] 7. latin_verbs_past.html
- [x] 8. latin_verbs_future_subjunctive.html
- [x] 9. latin_pronouns_prepositions.html
- [x] 10. latin_sentence_structure.html
- [x] 11. latin_numbers_time_calendar.html
- [x] 12. latin_daily_life_rome.html
- [x] 13. latin_law_science_medicine.html
- [x] 14. latin_religion_philosophy.html
- [x] 15. latin_reading_real_latin.html
- [x] 16. latin_legacy_modern.html

## Design Pattern Notes
- Each lesson: h1 title → card-info objectives → topic sections with tables → dialect-compare boxes → exercises → quiz → card-accent summary
- Classical/Ecclesiastical callout: .card-classical (red, 🏛️) and .card-ecclesiastical (gold, ⛪) throughout
- .dialect-compare grid for side-by-side comparisons
- Follows Korean/Russian/French site structure (site-nav.js injects header, nav, footer)

## Deployment
- Site to be hosted on Netlify at rays-latin.netlify.app
- All files are static HTML — no build step needed
