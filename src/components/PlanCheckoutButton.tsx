'use client';

import { useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';

interface PlanCheckoutButtonProps {
  priceId: string;
  planName: string;
  highlighted?: boolean;
}

export function PlanCheckoutButton({
  priceId,
  planName,
  highlighted,
}: PlanCheckoutButtonProps) {
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleCheckout = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priceId, planName }),
      });
      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setFeedback(data.message ?? 'Sessão de teste preparada no Stripe (Marcaí).');
    } catch {
      setFeedback('Não foi possível iniciar o checkout agora.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <button
        type="button"
        className={`btn ${highlighted ? 'btn-primary' : 'btn-outline'}`}
        style={{ width: '100%' }}
        onClick={handleCheckout}
        disabled={loading}
      >
        {loading ? <Loader2 size={17} /> : <ArrowRight size={17} />}
        {loading ? 'Abrindo checkout...' : `Assinar ${planName}`}
      </button>
      {feedback && (
        <p style={{ marginTop: 10, fontSize: '0.82rem', color: 'var(--emerald-soft)' }}>
          {feedback}
        </p>
      )}
    </div>
  );
}
