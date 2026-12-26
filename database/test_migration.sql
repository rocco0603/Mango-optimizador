-- Ejecutar únicamente contra una base de pruebas desechable de CI.
BEGIN;
DO $$ 
DECLARE
 admin_id uuid; req uuid; quote_id uuid; service_id uuid; payment_id uuid;
BEGIN
 INSERT INTO mango_accounts(email,role) VALUES ('admin-ci@example.invalid','admin') RETURNING id INTO admin_id;
 INSERT INTO mango_services(name,description,price_ars,active) VALUES ('Servicio CI','Fixture temporal',123,true) RETURNING id INTO service_id;
 INSERT INTO mango_requests(name,email,games,goal,selected_services,estimated_ars)
 VALUES ('CI Test','client-ci@example.invalid','["fortnite"]','fps','[]',0) RETURNING id INTO req;
 IF (SELECT components FROM mango_requests WHERE id=req) <> '{}'::jsonb THEN RAISE EXCEPTION 'components not optional'; END IF;
 INSERT INTO mango_quotes(request_id,items,total_ars,author_id) VALUES (req,'[]',123,admin_id) RETURNING id INTO quote_id;
 BEGIN
  INSERT INTO mango_quotes(request_id,items,total_ars,author_id) VALUES (req,'[]',123,admin_id);
  RAISE EXCEPTION 'multiple current quotes accepted';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
 UPDATE mango_quotes SET confirmed_at=now() WHERE id=quote_id;
 INSERT INTO mango_payments(quote_id,amount_ars) VALUES (quote_id,123) RETURNING id INTO payment_id;
 BEGIN
  INSERT INTO mango_payments(quote_id,amount_ars) VALUES (quote_id,123);
  RAISE EXCEPTION 'duplicate payment accepted';
 EXCEPTION WHEN unique_violation THEN NULL;
 END;
 BEGIN
  UPDATE mango_payments SET currency='USD' WHERE id=payment_id;
  RAISE EXCEPTION 'wrong currency accepted';
 EXCEPTION WHEN check_violation THEN NULL;
 END;
 INSERT INTO mango_optimizations(request_id) VALUES (req);
 IF (SELECT state FROM mango_optimizations WHERE request_id=req) <> 'awaiting_payment' THEN RAISE EXCEPTION 'invalid default optimization state'; END IF;
 BEGIN
  UPDATE mango_services SET price_ars=-1 WHERE id=service_id;
  RAISE EXCEPTION 'negative price accepted';
 EXCEPTION WHEN check_violation THEN NULL;
 END;
END $$;
ROLLBACK;
