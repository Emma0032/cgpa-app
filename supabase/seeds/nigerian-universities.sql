update public.schools as existing
set name = case existing.name
  when 'University of Ibadan (2016/17+ cohort)' then 'University of Ibadan'
  when 'University of Ilorin (B.Eng. Computer Engineering)' then 'University of Ilorin'
end
where existing.name in (
  'University of Ibadan (2016/17+ cohort)',
  'University of Ilorin (B.Eng. Computer Engineering)'
)
and not exists (
  select 1
  from public.schools as canonical
  where lower(btrim(canonical.name)) = lower(
    case existing.name
      when 'University of Ibadan (2016/17+ cohort)' then 'University of Ibadan'
      when 'University of Ilorin (B.Eng. Computer Engineering)' then 'University of Ilorin'
    end
  )
);

with university_names (name) as (
  values
    ('Abubakar Tafawa Balewa University, Bauchi'),
    ('Ahmadu Bello University, Zaria'),
    ('Bayero University, Kano'),
    ('Federal University Gashua, Yobe'),
    ('Federal University of Petroleum Resources, Effurun'),
    ('Federal University of Technology, Akure'),
    ('Federal University of Technology, Minna'),
    ('Federal University of Technology, Owerri'),
    ('Federal University, Dutse, Jigawa State'),
    ('Federal University, Dutsin-Ma, Katsina'),
    ('Federal University, Kashere, Gombe State'),
    ('Federal University, Lafia, Nasarawa State'),
    ('Federal University, Lokoja, Kogi State'),
    ('Alex Ekwueme University, Ndufu-Alike'),
    ('Federal University, Otuoke, Bayelsa'),
    ('Federal University, Oye-Ekiti, Ekiti State'),
    ('Federal University, Wukari, Taraba'),
    ('Federal University, Birnin Kebbi'),
    ('Federal University, Gusau, Zamfara'),
    ('Michael Okpara University of Agriculture, Umudike'),
    ('Modibbo Adama University, Yola'),
    ('National Open University of Nigeria'),
    ('Nigeria Police Academy, Wudil'),
    ('Nigerian Defence Academy, Kaduna'),
    ('Nnamdi Azikiwe University, Awka'),
    ('Obafemi Awolowo University, Ile-Ife'),
    ('University of Abuja'),
    ('Federal University of Agriculture, Abeokuta'),
    ('Joseph Sarwuan Tarka University, Makurdi'),
    ('University of Benin'),
    ('University of Calabar'),
    ('University of Ibadan'),
    ('University of Ilorin'),
    ('University of Jos'),
    ('University of Lagos'),
    ('University of Maiduguri'),
    ('University of Nigeria, Nsukka'),
    ('University of Port Harcourt'),
    ('University of Uyo'),
    ('Usmanu Danfodiyo University, Sokoto'),
    ('Nigerian Maritime University, Okerenkoko'),
    ('Air Force Institute of Technology, Kaduna'),
    ('Nigerian Army University, Biu'),
    ('Federal University of Health Sciences, Otukpo'),
    ('Federal University of Agriculture, Zuru'),
    ('Federal University of Technology, Babura'),
    ('Federal University of Technology, Ikot Abasi'),
    ('Federal University of Health Sciences, Azare'),
    ('Federal University of Health Sciences, Ila Orangun'),
    ('David Nweze Umahi Federal University of Medical Sciences, Uburu'),
    ('Federal University of Transportation, Daura'),
    ('National University of Science and Technology, Abuja'),
    ('Federal University of Agriculture, Bassam-Biri'),
    ('Federal University of Health Sciences, Kwale'),
    ('Federal University of Health Sciences, Katsina'),
    ('Federal University of Agriculture, Mubi'),
    ('Federal University of Education, Zaria'),
    ('Alvan Ikoku Federal University of Education, Owerri'),
    ('Yusuf Maitama Sule Federal University of Education, Kano'),
    ('Adeyemi Federal University of Education, Ondo'),
    ('Federal University of Allied Health Sciences, Enugu'),
    ('Federal University of Medicine and Medical Sciences, Abeokuta'),
    ('Federal University of Education, Pankshin'),
    ('Federal University of Education, Kontagora'),
    ('University of Maritime Studies, Oron'),
    ('Federal University of Environment and Technology, Tai'),
    ('Federal University of Applied Sciences, Kachia'),
    ('Tai Solarin Federal University of Education, Ijagun'),
    ('Federal University of Agriculture and Developmental Studies, Iragbiji'),
    ('Federal University of Technology and Environmental Studies, Iyin-Ekiti'),
    ('Federal University of Agriculture and Technology, Okeho'),
    ('Federal University of Health Sciences and Technology, Tsafe'),
    ('Federal University of Agriculture and Technology, Obio-Akpa'),
    ('Federal University of Science and Technology, Epe'),
    ('Federal University of Science and Technology, Kabo'),
    ('Admiralty University, Ibusa'),
    ('African Aviation and Aerospace University')
),
seed_data (name, grades) as (
  select
    university_names.name,
    case
      when university_names.name = 'University of Ibadan'
        then '{"A": 4, "B": 3, "C": 2, "D": 1, "E": 0}'::jsonb
      else '{"A": 5, "B": 4, "C": 3, "D": 2, "E": 1, "F": 0}'::jsonb
    end
  from university_names
)
insert into public.schools (name, grades)
select seed_data.name, seed_data.grades
from seed_data
where not exists (
  select 1
  from public.schools as existing
  where regexp_replace(lower(existing.name), '[^a-z0-9]', '', 'g')
    = regexp_replace(lower(seed_data.name), '[^a-z0-9]', '', 'g')
);
