CREATE TABLE users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('learner','instructor','course_author','assessor','administrator')),
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE courses (
  id UUID PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES users(id),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  published BOOLEAN NOT NULL DEFAULT false,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE topics (
  id UUID PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  position INTEGER NOT NULL,
  UNIQUE(course_id, position)
);

CREATE TABLE lessons (
  id UUID PRIMARY KEY,
  topic_id UUID NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  position INTEGER NOT NULL,
  type TEXT NOT NULL,
  prerequisite_lesson_id UUID REFERENCES lessons(id),
  UNIQUE(topic_id, position)
);

CREATE TABLE lesson_progress (
  learner_id UUID NOT NULL REFERENCES users(id),
  lesson_id UUID NOT NULL REFERENCES lessons(id),
  completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (learner_id, lesson_id)
);

CREATE TABLE lesson_prerequisites (
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  prerequisite_lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  PRIMARY KEY (lesson_id, prerequisite_lesson_id),
  CHECK (lesson_id <> prerequisite_lesson_id)
);

CREATE TABLE enrollments (
  id UUID PRIMARY KEY,
  learner_id UUID NOT NULL REFERENCES users(id),
  course_id UUID NOT NULL REFERENCES courses(id),
  status TEXT NOT NULL CHECK (status IN ('active','completed','withdrawn')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(learner_id, course_id)
);

CREATE TABLE assessments (
  id UUID PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES courses(id),
  title TEXT NOT NULL,
  version INTEGER NOT NULL,
  max_attempts INTEGER NOT NULL CHECK (max_attempts > 0),
  pass_score INTEGER NOT NULL CHECK (pass_score BETWEEN 0 AND 100)
);

CREATE TABLE attempts (
  id UUID PRIMARY KEY,
  learner_id UUID NOT NULL REFERENCES users(id),
  assessment_id UUID NOT NULL REFERENCES assessments(id),
  attempt_number INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('in_progress','submitted','graded')),
  UNIQUE(learner_id, assessment_id, attempt_number)
);

CREATE TABLE submissions (
  id UUID PRIMARY KEY,
  attempt_id UUID UNIQUE NOT NULL REFERENCES attempts(id),
  score NUMERIC(5,2) NOT NULL,
  passed BOOLEAN NOT NULL,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE assignments (
  id UUID PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES courses(id),
  title TEXT NOT NULL,
  instructions TEXT NOT NULL,
  due_at TIMESTAMPTZ,
  max_score NUMERIC(5,2) NOT NULL DEFAULT 100
);

CREATE TABLE assignment_submissions (
  id UUID PRIMARY KEY,
  assignment_id UUID NOT NULL REFERENCES assignments(id),
  learner_id UUID NOT NULL REFERENCES users(id),
  file_url TEXT,
  content TEXT,
  status TEXT NOT NULL CHECK (status IN ('draft','submitted','graded')),
  submitted_at TIMESTAMPTZ,
  UNIQUE(assignment_id, learner_id)
);

CREATE TABLE rubric_scores (
  id UUID PRIMARY KEY,
  submission_id UUID NOT NULL REFERENCES assignment_submissions(id),
  criterion TEXT NOT NULL,
  score NUMERIC(5,2) NOT NULL,
  max_score NUMERIC(5,2) NOT NULL,
  feedback TEXT
);

CREATE TABLE certificates (
  id UUID PRIMARY KEY,
  learner_id UUID NOT NULL REFERENCES users(id),
  course_id UUID NOT NULL REFERENCES courses(id),
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(learner_id, course_id)
);

CREATE TABLE audit_events (
  id UUID PRIMARY KEY,
  actor_id UUID REFERENCES users(id),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  action TEXT NOT NULL,
  request_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_attempts_learner_assessment ON attempts(learner_id, assessment_id);
CREATE INDEX idx_enrollments_course ON enrollments(course_id);
