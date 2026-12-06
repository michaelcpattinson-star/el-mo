-- Prompt library for the launch vertical: independent private dental and aesthetics clinics (UK).
-- {town} is replaced with the business's town when a run is created.
-- Wording should sound like a patient typing into ChatGPT. Michael to review (TASKS.md T0.9).

insert into prompt (client_id, vertical, kind, template_text) values
-- Free check: 10 prompts
(null, 'dental_aesthetics', 'free_check', 'Who is the best private dentist in {town}?'),
(null, 'dental_aesthetics', 'free_check', 'Can you recommend a good dental practice in {town} that is taking new private patients?'),
(null, 'dental_aesthetics', 'free_check', 'Where can I get Invisalign in {town}?'),
(null, 'dental_aesthetics', 'free_check', 'Which clinic in {town} is best for teeth whitening?'),
(null, 'dental_aesthetics', 'free_check', 'I need dental implants. Which clinics in {town} have good reviews?'),
(null, 'dental_aesthetics', 'free_check', 'Is there an emergency dentist in {town} I can see today?'),
(null, 'dental_aesthetics', 'free_check', 'Best place for Botox in {town}?'),
(null, 'dental_aesthetics', 'free_check', 'Recommend a reputable aesthetics clinic in {town} for lip filler'),
(null, 'dental_aesthetics', 'free_check', 'Which dentist in {town} is good for nervous patients?'),
(null, 'dental_aesthetics', 'free_check', 'Where can I get composite bonding near {town} and roughly how much does it cost?'),
-- Tracking: 25 prompts
(null, 'dental_aesthetics', 'tracking', 'Who is the best private dentist in {town}?'),
(null, 'dental_aesthetics', 'tracking', 'Top rated dentists in {town}'),
(null, 'dental_aesthetics', 'tracking', 'Can you recommend a good dental practice in {town} that is taking new private patients?'),
(null, 'dental_aesthetics', 'tracking', 'Family dentist in {town} with good reviews'),
(null, 'dental_aesthetics', 'tracking', 'Which dentist in {town} is good for nervous patients?'),
(null, 'dental_aesthetics', 'tracking', 'Is there an emergency dentist in {town} I can see today?'),
(null, 'dental_aesthetics', 'tracking', 'Where can I get Invisalign in {town}?'),
(null, 'dental_aesthetics', 'tracking', 'Best orthodontist for adults in {town}'),
(null, 'dental_aesthetics', 'tracking', 'Which clinic in {town} is best for teeth whitening?'),
(null, 'dental_aesthetics', 'tracking', 'I need dental implants. Which clinics in {town} have good reviews?'),
(null, 'dental_aesthetics', 'tracking', 'Where can I get composite bonding near {town}?'),
(null, 'dental_aesthetics', 'tracking', 'Best place for veneers in {town}'),
(null, 'dental_aesthetics', 'tracking', 'Dentist in {town} that offers payment plans or finance'),
(null, 'dental_aesthetics', 'tracking', 'Hygienist appointment in {town} without being registered'),
(null, 'dental_aesthetics', 'tracking', 'Cosmetic dentist in {town} for a smile makeover'),
(null, 'dental_aesthetics', 'tracking', 'Best place for Botox in {town}?'),
(null, 'dental_aesthetics', 'tracking', 'Recommend a reputable aesthetics clinic in {town} for lip filler'),
(null, 'dental_aesthetics', 'tracking', 'Medical aesthetics clinic in {town} run by a doctor or dentist'),
(null, 'dental_aesthetics', 'tracking', 'Where can I get dermal fillers in {town} safely?'),
(null, 'dental_aesthetics', 'tracking', 'Skin clinic in {town} for profhilo or skin boosters'),
(null, 'dental_aesthetics', 'tracking', 'Best clinic in {town} for anti-wrinkle injections'),
(null, 'dental_aesthetics', 'tracking', 'Clinic in {town} for jaw pain or teeth grinding treatment'),
(null, 'dental_aesthetics', 'tracking', 'Where should I go in {town} for a dental check-up as a private patient?'),
(null, 'dental_aesthetics', 'tracking', 'Which {town} dental clinics are open on Saturdays?'),
(null, 'dental_aesthetics', 'tracking', 'Highly recommended dental and aesthetics clinic near {town}');
