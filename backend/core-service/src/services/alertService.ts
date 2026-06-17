import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
    process.env.SUPABASE_URL || '',
    process.env.SUPABASE_KEY || ''
);

export type AlertType = 'HIGH_RISK_EMAIL' | 'SUSPICIOUS_PATTERN' | 'BULK_THREAT';

export const createAlert = async (
    emailId: string,
    alertType: AlertType,
    description: string
): Promise<void> => {
    const { error } = await supabase
        .from('alerts')
        .insert([{
            email_id: emailId,
            alert_type: alertType,
            description,
            is_resolved: false
        }]);

    if (error) {
        console.error('[AlertService] Failed to create alert:', error.message);
    } else {
        console.log(`[AlertService] Alert created: ${alertType} for email ${emailId}`);
    }
};

export const createHighRiskAlert = async (
    emailId: string,
    subject: string,
    sender: string,
    riskScore: number
): Promise<void> => {
    await createAlert(
        emailId,
        'HIGH_RISK_EMAIL',
        `High-risk email detected (score: ${riskScore}) — Subject: "${subject}" from ${sender}`
    );
};
