-- Clubs whose API-Football id was pinned by hand were saved without a crest.
-- API-Football serves each crest at a fixed address built from the team id.
UPDATE clubs c
SET logo_url = 'https://media.api-sports.io/football/teams/' || e.external_id || '.png'
FROM club_external_ids e
WHERE e.club_slug = c.slug AND e.source = 'api-football' AND c.logo_url IS NULL;
