-- Prueba aislada; no persiste cuentas ni factores.
BEGIN;
DO $$
DECLARE admin_id uuid; client_id uuid; accepted integer;
BEGIN
 INSERT INTO mango_accounts(email,role,verified_at) VALUES ('mfa-ci@example.invalid','admin',now()) RETURNING id INTO admin_id;
 INSERT INTO mango_accounts(email,role,verified_at) VALUES ('mfa-client-ci@example.invalid','customer',now()) RETURNING id INTO client_id;
 INSERT INTO mango_sessions(token_hash,account_id,expires_at) VALUES ('legacy-admin-session',admin_id,now()+interval '5 minutes'),('customer-session',client_id,now()+interval '5 minutes');
 IF EXISTS (SELECT 1 FROM mango_sessions s JOIN mango_accounts a ON a.id=s.account_id WHERE a.id=admin_id AND (a.role<>'admin' OR s.mfa_verified_at IS NOT NULL)) THEN RAISE EXCEPTION 'legacy admin session authorized'; END IF;
 IF NOT EXISTS (SELECT 1 FROM mango_sessions s JOIN mango_accounts a ON a.id=s.account_id WHERE a.id=client_id AND (a.role<>'admin' OR s.mfa_verified_at IS NOT NULL)) THEN RAISE EXCEPTION 'customer session blocked'; END IF;
 INSERT INTO mango_admin_mfa_challenges(token_hash,account_id,verified_at_snapshot,setup_cipher,expires_at) VALUES ('challenge-ci',admin_id,now(),'test-cipher',now()+interval '5 minutes');
 WITH claimed AS (
  DELETE FROM mango_admin_mfa_challenges WHERE token_hash='challenge-ci' AND account_id=admin_id AND expires_at>now() RETURNING account_id,setup_cipher
 ), enrolled AS (
  INSERT INTO mango_admin_mfa(account_id,secret_cipher,last_step) SELECT account_id,setup_cipher,100 FROM claimed RETURNING account_id
 ), saved AS (
  INSERT INTO mango_admin_mfa_recovery(account_id,code_hash) SELECT account_id,'recovery-ci' FROM enrolled
 ) INSERT INTO mango_sessions(token_hash,account_id,expires_at,mfa_verified_at) SELECT 'mfa-session-ci',account_id,now()+interval '30 minutes',now() FROM enrolled;
 IF NOT EXISTS (SELECT 1 FROM mango_sessions WHERE token_hash='mfa-session-ci' AND mfa_verified_at IS NOT NULL) THEN RAISE EXCEPTION 'MFA session missing'; END IF;
 UPDATE mango_admin_mfa SET last_step=100 WHERE account_id=admin_id AND last_step<100; GET DIAGNOSTICS accepted=ROW_COUNT;
 IF accepted<>0 THEN RAISE EXCEPTION 'TOTP replay accepted'; END IF;
 UPDATE mango_admin_mfa SET last_step=101 WHERE account_id=admin_id AND last_step<101; GET DIAGNOSTICS accepted=ROW_COUNT;
 IF accepted<>1 THEN RAISE EXCEPTION 'next TOTP rejected'; END IF;
 DELETE FROM mango_admin_mfa_recovery WHERE account_id=admin_id AND code_hash='recovery-ci'; GET DIAGNOSTICS accepted=ROW_COUNT;
 IF accepted<>1 THEN RAISE EXCEPTION 'recovery code not consumed'; END IF;
 DELETE FROM mango_admin_mfa_recovery WHERE account_id=admin_id AND code_hash='recovery-ci'; GET DIAGNOSTICS accepted=ROW_COUNT;
 IF accepted<>0 THEN RAISE EXCEPTION 'recovery code replay accepted'; END IF;
END $$;
ROLLBACK;
