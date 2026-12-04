'use client';
import { useEffect, useState } from 'react';
import { API_URL, type PricingPlan } from '@/data/siteConfig';

interface ApiPlan { id: number; name: string; duration_days: number; price: string | number }

function toPlan(p: ApiPlan): PricingPlan {
  const months = Math.max(1, Math.round(p.duration_days / 30));
  const unit = months === 1 ? '/mo' : months === 12 ? '/yr' : `/${months}mo`;
  return { id: String(p.id), label: p.name, price: Math.round(Number(p.price)), months, unit };
}

/**
 * Live plans from the backend, the only source of prices on the site.
 * `status` stays 'loading' until the request settles, so nothing stale shows.
 */
export function usePlans() {
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [trialDays, setTrialDays] = useState<number | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/api/public/plans`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: { plans: ApiPlan[]; trial_days: number | null }) => {
        if (cancelled) return;
        if (!data.plans?.length) {
          setStatus('error');
          return;
        }
        const next = data.plans.map(toPlan).sort((a, b) => a.months - b.months);
        // Longest plan is the "best value" one.
        if (next.length > 1) next[next.length - 1].best = true;
        setPlans(next);
        setTrialDays(data.trial_days);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { plans, trialDays, status };
}
