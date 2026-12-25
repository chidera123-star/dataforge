-- Seed programmes (fees left null: set them in the admin / Supabase dashboard)
insert into public.programmes (slug, title, tagline, level, duration, format, sort_order) values
  ('data-analytics-professional', 'Data Analytics Professional Training', 'The full zero-to-job-ready track', 'Beginner friendly', '24 weeks', '100% online', 0),
  ('excel-for-data-analysis', 'Excel for Data Analysis', 'Find your footing with data', 'Beginner', '6 weeks', '100% online', 1),
  ('sql-fundamentals', 'SQL Fundamentals', 'Ask your data the right questions', 'Beginner to intermediate', '6 weeks', '100% online', 2),
  ('power-bi-dashboards', 'Power BI Dashboards', 'Turn numbers into decisions', 'Intermediate', '6 weeks', '100% online', 3),
  ('python-for-data-analysis', 'Python for Data Analysis', 'Go further with code', 'Intermediate', '6 weeks', '100% online', 4)
on conflict (slug) do nothing;

insert into public.cohorts (programme_id, name, starts_on, ends_on, enrolment_open)
select id, 'Cohort 1', date '2027-02-01', date '2027-07-19', true
from public.programmes where slug = 'data-analytics-professional'
on conflict do nothing;

-- To make yourself an admin after signing up:
--   update public.profiles set role = 'admin' where email = 'you@example.com';

-- ── Skills assessment starter question bank (edit in Admin → Assessments) ──
-- Run after the 20261207000000_portals.sql migration.
insert into public.assessment_questions (area, prompt, options, answer, sort_order) values
  ('Data Fundamentals', 'Which of these is an example of categorical data?', array['Monthly revenue', 'Customer region', 'Order quantity', 'Delivery time in hours'], 1, 1),
  ('Data Fundamentals', 'A row in a well-structured dataset usually represents…', array['One variable', 'One observation or record', 'A summary of the whole table', 'A chart'], 1, 2),
  ('Data Fundamentals', 'The median of 3, 7, 8, 12, 40 is…', array['8', '14', '7', '12'], 0, 3),
  ('Excel', 'Which feature summarises thousands of rows by category in a few clicks?', array['Conditional formatting', 'Pivot table', 'Freeze panes', 'Text to columns'], 1, 1),
  ('Excel', 'What does =COUNTIF(A2:A100, "Lagos") return?', array['The sum of A2:A100', 'How many cells equal "Lagos"', 'The first row containing "Lagos"', 'An error'], 1, 2),
  ('Excel', 'Which function looks up a value in another table by a matching key?', array['XLOOKUP', 'CONCAT', 'ROUND', 'TODAY'], 0, 3),
  ('SQL', 'Which clause filters rows before they are grouped?', array['HAVING', 'ORDER BY', 'WHERE', 'LIMIT'], 2, 1),
  ('SQL', 'Which join keeps every row from the left table, even without a match?', array['INNER JOIN', 'LEFT JOIN', 'CROSS JOIN', 'SELF JOIN'], 1, 2),
  ('SQL', 'SELECT region, SUM(sales) FROM orders … needs which clause to work?', array['GROUP BY region', 'ORDER BY sales', 'DISTINCT region', 'WHERE sales > 0'], 0, 3),
  ('Power BI', 'In Power BI, where do you clean and reshape data before modelling?', array['Power Query', 'The report canvas', 'Bookmarks', 'Themes'], 0, 1),
  ('Power BI', 'DAX is mainly used to…', array['Style visuals', 'Write measures and calculated columns', 'Share reports', 'Import images'], 1, 2),
  ('Power BI', 'A star schema has one fact table connected to…', array['Other fact tables only', 'Dimension tables', 'No other tables', 'Charts'], 1, 3),
  ('Python', 'Which library is most used for tabular data analysis in Python?', array['pandas', 'requests', 'flask', 'pygame'], 0, 1),
  ('Python', 'df.head() in pandas shows…', array['The column names only', 'The first rows of the DataFrame', 'Summary statistics', 'The last rows'], 1, 2),
  ('Python', 'What does len([4, 8, 15]) return?', array['27', '3', '15', '4'], 1, 3),
  ('Analytical Thinking', 'Sales rose 20% the same month ads doubled. What is the safest conclusion?', array['The ads caused the rise', 'The two are related; more evidence is needed for cause', 'Ads have no effect', 'Sales will double next month'], 1, 1),
  ('Analytical Thinking', 'Before building a dashboard, the first question to ask is…', array['Which colours to use', 'What decision will this help someone make?', 'How many charts fit', 'Which font to use'], 1, 2),
  ('Analytical Thinking', 'A dataset has 30% missing values in one column. A good first step is to…', array['Delete the whole dataset', 'Investigate why the values are missing', 'Fill them all with zero', 'Ignore the column forever'], 1, 3)
on conflict do nothing;
