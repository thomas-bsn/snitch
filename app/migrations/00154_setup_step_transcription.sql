-- +goose Up
-- The optional wizard step that chooses the transcription server (#285), before the first Worker.
ALTER TABLE setup_steps DROP CONSTRAINT IF EXISTS setup_steps_step_check;
ALTER TABLE setup_steps ADD CONSTRAINT setup_steps_step_check CHECK (step IN ('discord','semantic_search','transcription','worker','import','location','huggingface'));

-- +goose Down
DELETE FROM setup_steps WHERE step='transcription';
ALTER TABLE setup_steps DROP CONSTRAINT IF EXISTS setup_steps_step_check;
ALTER TABLE setup_steps ADD CONSTRAINT setup_steps_step_check CHECK (step IN ('discord','semantic_search','worker','import','location','huggingface'));
