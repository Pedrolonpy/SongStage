-- Track whether the user has completed the interactive welcome/onboarding flow.
ALTER TABLE app_settings ADD COLUMN onboarding_completed INTEGER NOT NULL DEFAULT 0;
