'use client';
import {useEffect} from 'react';
import {trackPassReturn} from '@/lib/funnel-client';

export default function PassReceipt({ready}:{ready:boolean}) {
  useEffect(()=>trackPassReturn('baljuPass',ready?'paid_open':'payment_pending'),[ready]);
  return null;
}
