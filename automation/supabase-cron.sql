-- Optional hosted scheduler. Run once after migrations if not using n8n.
create extension if not exists pg_cron;
select cron.schedule(
    'copilot-due-reminders', '*/5 * * * *', 'select public.record_due_reminders()'
);

-- Check the latest executions without returning customer data.
select details.start_time, details.status
from cron.job_run_details details
join cron.job job using (jobid)
where job.jobname = 'copilot-due-reminders'
order by details.start_time desc limit 5;

-- To switch to n8n after verifying its first execution:
-- select cron.unschedule('copilot-due-reminders');
