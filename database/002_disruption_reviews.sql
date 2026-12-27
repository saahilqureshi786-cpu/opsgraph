CREATE TABLE IF NOT EXISTS disruption_reviews (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    email_subject TEXT NOT NULL,
    email_body TEXT NOT NULL,

    extraction JSONB NOT NULL,
    verification JSONB NOT NULL,

    status TEXT NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected')),

    review_note TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reviewed_at TIMESTAMPTZ
);