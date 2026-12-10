import { id } from '../../i18n/id';
import type { TherapistDetails } from './api';

export type ProfileForm = {
  bio: string;
  serviceName: string;
  serviceDescription: string;
  price: string;
};

export type ProfileErrors = { serviceName?: string; price?: string };

const MAX_PRICE = 100_000_000;

export function parseProfile(
  form: ProfileForm,
): { details: TherapistDetails } | { errors: ProfileErrors } {
  const t = id.therapistProfile.validation;
  const errors: ProfileErrors = {};
  const serviceName = form.serviceName.trim();
  const price = form.price.trim();

  if (!serviceName) errors.serviceName = t.serviceNameRequired;
  if (!/^\d+$/.test(price) || Number(price) > MAX_PRICE) errors.price = t.priceInvalid;
  if (errors.serviceName || errors.price) return { errors };

  return {
    details: {
      bio: form.bio.trim(),
      serviceName,
      serviceDescription: form.serviceDescription.trim(),
      priceIdr: Number(price),
    },
  };
}
