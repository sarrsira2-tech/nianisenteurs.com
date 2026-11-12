-- Cap Candidature — schéma initial
CREATE TABLE users (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email           text NOT NULL,
  password_hash   text NOT NULL,
  name            text NOT NULL,
  role            text NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  locale          text NOT NULL DEFAULT 'fr' CHECK (locale IN ('fr','en')),
  plan            text NOT NULL DEFAULT 'free',
  advisor_sharing boolean NOT NULL DEFAULT false,
  created_at      timestamptz NOT NULL DEFAULT now(),
  last_login_at   timestamptz
);
CREATE UNIQUE INDEX users_email_key ON users (lower(email));

CREATE TABLE sessions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash  text NOT NULL UNIQUE,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

-- Journal des consentements (preuve : quoi, quelle version, quand)
CREATE TABLE consents (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind        text NOT NULL CHECK (kind IN ('terms_privacy','ai_processing','advisor_sharing')),
  version     text NOT NULL,
  granted     boolean NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX consents_user_idx ON consents(user_id);

-- Le fichier d'origine n'est jamais conservé : seul le texte extrait, chiffré.
CREATE TABLE resumes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  filename    text NOT NULL,
  kind        text NOT NULL CHECK (kind IN ('pdf','docx')),
  char_count  integer NOT NULL,
  text_enc    text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);
CREATE INDEX resumes_user_idx ON resumes(user_id);

CREATE TABLE analyses (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  resume_id     uuid NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
  job_title     text NOT NULL,
  company       text NOT NULL DEFAULT '',
  market        text NOT NULL CHECK (market IN ('ca','fr','intl')),
  lang          text NOT NULL CHECK (lang IN ('fr','en')),
  score         integer NOT NULL,
  provider      text NOT NULL,
  model         text NOT NULL,
  job_text_enc  text NOT NULL,
  result_enc    text NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX analyses_user_idx ON analyses(user_id, created_at DESC);

CREATE TABLE generations (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  analysis_id  uuid NOT NULL REFERENCES analyses(id) ON DELETE CASCADE,
  kind         text NOT NULL CHECK (kind IN ('optimized_cv','cover_letter','interview_prep')),
  provider     text NOT NULL,
  content_enc  text NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX generations_analysis_idx ON generations(analysis_id, created_at DESC);

CREATE TABLE applications (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  analysis_id     uuid REFERENCES analyses(id) ON DELETE SET NULL,
  company         text NOT NULL,
  title           text NOT NULL,
  location        text NOT NULL DEFAULT '',
  url             text NOT NULL DEFAULT '',
  status          text NOT NULL DEFAULT 'to_apply'
                  CHECK (status IN ('to_apply','applied','interview','offer','rejected','withdrawn')),
  applied_at      date,
  next_action     text NOT NULL DEFAULT '',
  next_action_at  date,
  notes_enc       text,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX applications_user_idx ON applications(user_id, updated_at DESC);

-- Journal d'audit : accès administrateur et suppressions. Jamais de contenu de CV.
CREATE TABLE audit_log (
  id              bigserial PRIMARY KEY,
  actor_id        uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_email     text NOT NULL DEFAULT '',
  target_user_id  uuid,
  action          text NOT NULL,
  detail          text NOT NULL DEFAULT '',
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_created_idx ON audit_log(created_at DESC);
