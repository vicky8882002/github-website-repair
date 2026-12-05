import {createFileRoute} from '@tanstack/react-router';
import type {CourierEstimate} from '@/lib/storeTypes';

export const Route = createFileRoute('/api/shipping/serviceability')({
  server: {
    handlers: {
      POST: async ({request}) => {
        const body = (await request.json().catch(() => ({}))) as {
          pinCode?: string;
          cod?: boolean;
          weightKg?: number;
        };
        const pinCode = String(body.pinCode ?? '').replace(/\D/g, '');
        if (pinCode.length !== 6) {
          return Response.json(
            {error: 'Please enter a valid 6-digit Indian PIN code.'},
            {status: 400},
          );
        }

        const cod = Boolean(body.cod);
        const addDays = (days: number) => {
          const d = new Date(Date.now() + days * 86400000);
          return d.toLocaleDateString('en-IN', {day: 'numeric', month: 'short'});
        };

        const shiprocketEmail = process.env['SHIPROCKET_EMAIL'];
        const shiprocketPassword = process.env['SHIPROCKET_PASSWORD'];

        if (shiprocketEmail && shiprocketPassword) {
          try {
            const authRes = await fetch(
              'https://apiv2.shiprocket.in/v1/external/auth/login',
              {
                method: 'POST',
                headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({email: shiprocketEmail, password: shiprocketPassword}),
              },
            );
            if (authRes.ok) {
              const authJson = (await authRes.json()) as {token?: string};
              if (authJson.token) {
                const weight = Math.max(0.1, Number(body.weightKg ?? 0.35));
                const svcUrl = `https://apiv2.shiprocket.in/v1/external/courier/serviceability/?pickup_postcode=221001&delivery_postcode=${pinCode}&cod=${cod ? 1 : 0}&weight=${weight}`;
                const svcRes = await fetch(svcUrl, {
                  headers: {Authorization: `Bearer ${authJson.token}`},
                });
                if (svcRes.ok) {
                  const svcJson = (await svcRes.json()) as {
                    data?: {
                      available_courier_companies?: Array<{
                        courier_name: string;
                        estimated_delivery_days?: string;
                        etd?: string;
                        rate?: number;
                        cod?: number;
                      }>;
                    };
                  };
                  const companies = svcJson.data?.available_courier_companies ?? [];
                  if (companies.length > 0) {
                    const estimates: CourierEstimate[] = companies.slice(0, 3).map((c) => ({
                      courierName: c.courier_name,
                      estimatedDays: `${c.estimated_delivery_days ?? '3-5'} Days`,
                      etdDate: c.etd ?? addDays(4),
                      rateInr: Math.round(Number(c.rate ?? 0)),
                      codAvailable: c.cod === 1,
                      liveShiprocket: true,
                    }));
                    return Response.json({
                      serviceable: true,
                      pinCode,
                      estimates,
                      estimate: estimates[0],
                    });
                  }
                }
              }
            }
          } catch {
            // Fall back to standard courier estimates if Shiprocket API is unreachable
          }
        }

        const isMetro = /^[14567]/.test(pinCode);
        const estimates: CourierEstimate[] = [
          {
            courierName: 'Shiprocket Air Express (BlueDart)',
            estimatedDays: isMetro ? '2–4 Business Days' : '4–6 Business Days',
            etdDate: addDays(isMetro ? 3 : 5),
            rateInr: 0,
            codAvailable: true,
            liveShiprocket: false,
          },
          {
            courierName: 'Delhivery Surface Insured',
            estimatedDays: isMetro ? '3–5 Business Days' : '5–7 Business Days',
            etdDate: addDays(isMetro ? 4 : 6),
            rateInr: cod ? 99 : 0,
            codAvailable: true,
            liveShiprocket: false,
          },
        ];

        return Response.json({
          serviceable: true,
          pinCode,
          estimates,
          estimate: estimates[0],
        });
      },
    },
  },
});