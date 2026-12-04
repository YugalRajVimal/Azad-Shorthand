'use client';
import { useEffect, useState } from 'react';
import { API_URL, pricing, type PricingPlan } from '@/data/siteConfig';

interface ApiPlan { id: number; name: string; duration_days: number; price: string | number }

function toPlan(p: ApiPlan): PricingPlan {
  const months = Math.max(1, Math.round(p.duration_days / 30));
  const unit = months === 1 ? '/mo' : months === 12 ? '/yr' : `/${months}mo`;
  return { id: String(p.id), label: p.name, price: Math.round(Number(p.price)), months, unit };
}

/**
 * Live plans from the backend. Renders the built-in prices first (so the
 * static export never shows an empty card), then swaps in the live ones.
 */
export function usePlans() {
  const [plans, setPlans] = useState<PricingPlan[]>(pricing.plans);
  const [trialDays, setTrialDays] = useState<number | null>(3);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/api/public/plans`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: { plans: ApiPlan[]; trial_days: number | null }) => {
        if (cancelled || !data.plans?.length) return;
        const next = data.plans.map(toPlan).sort((a, b) => a.months - b.months);
        // Longest plan is the "best value" one.
        if (next.length > 1) next[next.length - 1].best = true;
        setPlans(next);
        setTrialDays(data.trial_days);
        setLive(true);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  return { plans, trialDays, live };
}
