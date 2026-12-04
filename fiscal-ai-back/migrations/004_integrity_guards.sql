CREATE FUNCTION fiscalai_set_updated_at() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION fiscalai_set_updated_at();
CREATE TRIGGER trg_issuer_companies_updated_at
  BEFORE UPDATE ON issuer_companies FOR EACH ROW EXECUTE FUNCTION fiscalai_set_updated_at();
CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION fiscalai_set_updated_at();
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION fiscalai_set_updated_at();
CREATE TRIGGER trg_processing_batches_updated_at
  BEFORE UPDATE ON processing_batches FOR EACH ROW EXECUTE FUNCTION fiscalai_set_updated_at();
CREATE TRIGGER trg_generation_jobs_updated_at
  BEFORE UPDATE ON generation_jobs FOR EACH ROW EXECUTE FUNCTION fiscalai_set_updated_at();
CREATE TRIGGER trg_batch_items_updated_at
  BEFORE UPDATE ON batch_items FOR EACH ROW EXECUTE FUNCTION fiscalai_set_updated_at();
CREATE TRIGGER trg_ai_agents_updated_at
  BEFORE UPDATE ON ai_agents FOR EACH ROW EXECUTE FUNCTION fiscalai_set_updated_at();
CREATE TRIGGER trg_prompts_updated_at
  BEFORE UPDATE ON prompts FOR EACH ROW EXECUTE FUNCTION fiscalai_set_updated_at();
CREATE TRIGGER trg_embedding_profiles_updated_at
  BEFORE UPDATE ON embedding_profiles FOR EACH ROW EXECUTE FUNCTION fiscalai_set_updated_at();
CREATE TRIGGER trg_draft_proposals_updated_at
  BEFORE UPDATE ON draft_proposals FOR EACH ROW EXECUTE FUNCTION fiscalai_set_updated_at();
CREATE TRIGGER trg_knowledge_documents_updated_at
  BEFORE UPDATE ON knowledge_documents FOR EACH ROW EXECUTE FUNCTION fiscalai_set_updated_at();
CREATE TRIGGER trg_simulated_documents_updated_at
  BEFORE UPDATE ON simulated_fiscal_documents FOR EACH ROW EXECUTE FUNCTION fiscalai_set_updated_at();

CREATE FUNCTION fiscalai_validate_human_review_hash() RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  expected_hash char(64);
BEGIN
  SELECT proposal_sha256
    INTO expected_hash
    FROM draft_proposals
   WHERE id = NEW.draft_proposal_id
     AND proposal_version = NEW.proposal_version;

  IF NOT FOUND OR expected_hash IS DISTINCT FROM NEW.reviewed_proposal_sha256 THEN
    RAISE EXCEPTION 'A revisão deve corresponder ao hash da versão da proposta.'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_human_reviews_match_proposal
  BEFORE INSERT ON human_reviews
  FOR EACH ROW EXECUTE FUNCTION fiscalai_validate_human_review_hash();

CREATE FUNCTION fiscalai_prevent_human_review_mutation() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Revisões humanas são append-only; registre uma nova decisão.'
    USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER trg_human_reviews_immutable
  BEFORE UPDATE OR DELETE ON human_reviews
  FOR EACH ROW EXECUTE FUNCTION fiscalai_prevent_human_review_mutation();

CREATE FUNCTION fiscalai_require_human_approval_for_demo_document() RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  recorded_decision text;
  reviewer_is_authorized boolean;
BEGIN
  IF NEW.status = 'approved_demo' THEN
    SELECT review.decision, (reviewer.status = 'active' AND reviewer.role IN ('reviewer', 'admin'))
      INTO recorded_decision, reviewer_is_authorized
      FROM human_reviews AS review
      JOIN users AS reviewer ON reviewer.id = review.reviewer_user_id
     WHERE review.id = NEW.approval_review_id
       AND review.draft_proposal_id = NEW.draft_proposal_id;

    IF NOT FOUND OR recorded_decision <> 'approved' OR reviewer_is_authorized IS DISTINCT FROM true THEN
      RAISE EXCEPTION 'Documento demonstrativo exige aprovação de revisor autorizado vinculada à proposta.'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_simulated_document_human_approval
  BEFORE INSERT OR UPDATE OF status, approval_review_id, draft_proposal_id
  ON simulated_fiscal_documents
  FOR EACH ROW EXECUTE FUNCTION fiscalai_require_human_approval_for_demo_document();

CREATE FUNCTION fiscalai_validate_embedding_dimensions() RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  configured_dimensions integer;
BEGIN
  IF NEW.embedding IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT vector_dimensions
    INTO configured_dimensions
    FROM embedding_profiles
   WHERE id = NEW.embedding_profile_id;

  IF NOT FOUND OR configured_dimensions IS NULL THEN
    RAISE EXCEPTION 'O perfil de embedding deve possuir dimensão configurada antes da indexação.'
      USING ERRCODE = '23514';
  END IF;

  IF vector_dims(NEW.embedding) <> configured_dimensions THEN
    RAISE EXCEPTION 'A dimensão do vetor não corresponde ao perfil de embedding associado.'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_knowledge_chunks_embedding_dimensions
  BEFORE INSERT OR UPDATE OF embedding, embedding_profile_id
  ON knowledge_chunks
  FOR EACH ROW EXECUTE FUNCTION fiscalai_validate_embedding_dimensions();

CREATE FUNCTION fiscalai_prevent_incompatible_embedding_dimension_change() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.vector_dimensions IS DISTINCT FROM NEW.vector_dimensions
     AND EXISTS (
       SELECT 1
         FROM knowledge_chunks
        WHERE embedding_profile_id = OLD.id
          AND embedding IS NOT NULL
          AND (NEW.vector_dimensions IS NULL OR vector_dims(embedding) <> NEW.vector_dimensions)
     ) THEN
    RAISE EXCEPTION 'Reindexe os fragmentos antes de alterar a dimensão do perfil.'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_embedding_profiles_preserve_dimensions
  BEFORE UPDATE OF vector_dimensions ON embedding_profiles
  FOR EACH ROW EXECUTE FUNCTION fiscalai_prevent_incompatible_embedding_dimension_change();

CREATE FUNCTION fiscalai_prevent_reviewed_proposal_content_change() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF (OLD.proposal_version, OLD.schema_version, OLD.proposal_payload, OLD.proposal_sha256)
     IS DISTINCT FROM
     (NEW.proposal_version, NEW.schema_version, NEW.proposal_payload, NEW.proposal_sha256)
     AND EXISTS (
       SELECT 1 FROM human_reviews WHERE draft_proposal_id = OLD.id
     ) THEN
    RAISE EXCEPTION 'Não é permitido alterar conteúdo de proposta já revisada; crie nova versão.'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_reviewed_proposal_content_immutable
  BEFORE UPDATE ON draft_proposals
  FOR EACH ROW EXECUTE FUNCTION fiscalai_prevent_reviewed_proposal_content_change();

CREATE FUNCTION fiscalai_prevent_audit_log_mutation() RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Logs de auditoria são append-only.' USING ERRCODE = '23514';
END;
$$;

CREATE TRIGGER trg_audit_logs_immutable
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION fiscalai_prevent_audit_log_mutation();
