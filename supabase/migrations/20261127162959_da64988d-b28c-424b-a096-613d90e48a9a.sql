CREATE TABLE public.divulgacoes_diarias (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), dia date NOT NULL UNIQUE, pecas jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.divulgacoes_diarias TO service_role;
ALTER TABLE public.divulgacoes_diarias ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.maps_sincronizacoes (chave text PRIMARY KEY, resultado jsonb, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.maps_sincronizacoes TO service_role;
ALTER TABLE public.maps_sincronizacoes ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.radar_touch_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER divulgacoes_touch BEFORE UPDATE ON public.divulgacoes_diarias FOR EACH ROW EXECUTE FUNCTION public.radar_touch_updated_at();
CREATE TRIGGER maps_sync_touch BEFORE UPDATE ON public.maps_sincronizacoes FOR EACH ROW EXECUTE FUNCTION public.radar_touch_updated_at();