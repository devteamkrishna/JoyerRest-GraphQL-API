-- ============================================
-- Migration: Create Joyer Types and Selections Tables
-- ============================================

-- ============================================
-- 1. Joyer Types Table
-- Stores main joyer types (Baby Joyer, Couple, Family, etc.)
-- ============================================
CREATE TABLE IF NOT EXISTS public.joyer_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for joyer_types
CREATE INDEX IF NOT EXISTS idx_joyer_types_name ON public.joyer_types(name);
CREATE INDEX IF NOT EXISTS idx_joyer_types_display_order ON public.joyer_types(display_order);

-- ============================================
-- 2. Joyer Type Selections Table
-- Stores selections/options for each joyer type
-- ============================================
CREATE TABLE IF NOT EXISTS public.joyer_type_selections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    joyer_type_id UUID NOT NULL REFERENCES public.joyer_types(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure unique selection names per type
    UNIQUE(joyer_type_id, name)
);

-- Indexes for joyer_type_selections
CREATE INDEX IF NOT EXISTS idx_joyer_type_selections_type_id ON public.joyer_type_selections(joyer_type_id);
CREATE INDEX IF NOT EXISTS idx_joyer_type_selections_name ON public.joyer_type_selections(name);
CREATE INDEX IF NOT EXISTS idx_joyer_type_selections_display_order ON public.joyer_type_selections(display_order);

-- ============================================
-- 3. Trigger to update updated_at timestamp
-- ============================================
CREATE TRIGGER update_joyer_types_updated_at
    BEFORE UPDATE ON public.joyer_types
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_joyer_type_selections_updated_at
    BEFORE UPDATE ON public.joyer_type_selections
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================
-- 4. Row Level Security (RLS) Policies
-- ============================================
ALTER TABLE public.joyer_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.joyer_type_selections ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Everyone can view joyer types
CREATE POLICY "Anyone can view joyer types"
    ON public.joyer_types FOR SELECT
    USING (true);

-- RLS Policy: Everyone can view joyer type selections
CREATE POLICY "Anyone can view joyer type selections"
    ON public.joyer_type_selections FOR SELECT
    USING (true);

-- ============================================
-- 5. Grant permissions
-- ============================================
GRANT SELECT ON public.joyer_types TO anon, authenticated;
GRANT SELECT ON public.joyer_type_selections TO anon, authenticated;

-- ============================================
-- 6. Insert Joyer Types
-- ============================================
INSERT INTO public.joyer_types (name, description, display_order) VALUES
('Baby Joyer', 'Refers to infants and toddlers (0-2 years).', 1),
('Couple', NULL, 2),
('Family', NULL, 3),
('Friends', 'Two or more Joyers who share their activities with other Joyers.', 4),
('Ghost', 'Only the account owner can see the followers and following of a Ghost Joyer. This information is completely hidden from everyone else.', 5),
('Nickname', NULL, 6),
('Pet', NULL, 7),
('Royalty & Nobility', NULL, 8),
('Special Needs Joyer', NULL, 9),
('Student', NULL, 10),
('Typical Joyer', 'Represents the regular Joyers.', 11)
ON CONFLICT (name) DO NOTHING;

-- ============================================
-- 7. Insert Pet Selections (265 selections)
-- ============================================
DO $$
DECLARE
    pet_type_id UUID;
    pet_names TEXT[] := ARRAY[
        'Aardvark', 'African Buffalo', 'Agave Worm', 'Albatross', 'Alligator', 'Alpaca', 'American Buffalo', 'Anoa',
        'Ant', 'Anteater', 'Antelope', 'Ape', 'Aquarium Fish', 'Armadillo', 'Baboon', 'Badger',
        'Bamboo Worm', 'Barb Fish', 'Barracuda', 'Bat', 'Bear', 'Beaver', 'Bee', 'Betta Fish',
        'Bird', 'Bison', 'Boar', 'Buffalo', 'Bull', 'Butterfly', 'Calf', 'Camel',
        'Canary', 'Caribou', 'Cassowary', 'Cat', 'Centipede', 'Cephalopod', 'Chamois', 'Cheetah',
        'Chicken', 'Chimpanzee', 'Chinchilla', 'Chough', 'Cicada', 'Clam', 'Coati', 'Cobra',
        'Cockroach', 'Cod', 'Common Merganser', 'Cormorant', 'Cow', 'Coyote', 'Crab', 'Crane',
        'Crayfish', 'Cricket', 'Crocodile', 'Crow', 'Curlew', 'Deer', 'Dinosaur', 'Dog',
        'Dogfish', 'Dolphin', 'Donkey', 'Dotterel', 'Dove', 'Dragonfly', 'Duck', 'Dugong',
        'Dung Beetle', 'Dunlin', 'Eagle', 'Earthworm', 'Echidna', 'Eel', 'Eland', 'Elephant',
        'Elephant Seal', 'Elk', 'Emu', 'Falcon', 'Ferret', 'Finch', 'Fish', 'Flamingo',
        'Fly', 'Fly Pupa', 'Fox', 'Frog', 'Gaur', 'Gazelle', 'Gerbil', 'Giant Panda',
        'Giraffe', 'Gnat', 'Goat', 'Goldfinch', 'Goldfish', 'Goose', 'Gorilla', 'Goshawk',
        'Grasshopper', 'Grouse', 'Guanaco', 'Guinea Fowl', 'Guinea Pig', 'Gull', 'Guppy', 'Hamster',
        'Hare', 'Hawk', 'Hedgehog', 'Heron', 'Herring', 'Hippopotamus', 'Hornet', 'Hornworm',
        'Horse', 'Hummingbird', 'Hyena', 'Ibex', 'Ibis', 'Jackal', 'Jaguar', 'Jay',
        'Jellyfish', 'Jumil', 'June Bug', 'Kangaroo', 'Kinkajou', 'Koala', 'Koi Fish', 'Komodo Dragon',
        'Kouprey', 'Kudu', 'Lapwing', 'Lark', 'Lemur', 'Leopard', 'Lion', 'Llama',
        'Lobster', 'Locust', 'Loris', 'Louse', 'Lyrebird', 'Magpie', 'Mallard', 'Mammoth',
        'Manatee', 'Mandrill', 'Mealworm', 'Midge Fly', 'Mink', 'Mole', 'Molly Fish', 'Mongoose',
        'Monkey', 'Moose', 'Mopane Worm', 'Mouse', 'Mussel', 'Narwhal', 'Nerite', 'Newt',
        'Nightingale', 'Nsenene', 'Octopus', 'Okapi', 'Opossum', 'Ostrich', 'Otter', 'Owl',
        'Oyster', 'Panda', 'Panther', 'Parrot', 'Partridge', 'Peafowl', 'Pelican', 'Penguin',
        'Pheasant', 'Pig', 'Pigeon', 'Pill-Bug', 'Polar Bear', 'Pony', 'Porcupine', 'Porpoise',
        'Prairie Dog', 'Quail', 'Quelea', 'Quetzal', 'Rabbit', 'Raccoon', 'Ram', 'Rat',
        'Raven', 'Red Deer', 'Red Panda', 'Reindeer', 'Rhinoceros', 'Rodent', 'Roe', 'Rook',
        'Sago Grub', 'Salamander', 'Salmon', 'Sand Dollar', 'Sandpiper', 'Sardine', 'Scorpion', 'Sea Lion',
        'Sea Urchin', 'Seahorse', 'Seal', 'Shark', 'Sheep', 'Shellfish', 'Shrew', 'Shrimp',
        'Siamese Fighting Fish', 'Silk Worm', 'Silver Fox', 'Skunk', 'Sloth', 'Snail', 'Snake', 'Spider',
        'Squirrel', 'Starling', 'Swan', 'Tapir', 'Tarantula', 'Tarsier', 'Termite', 'Tiger',
        'Toad', 'Turkey', 'Turtle', 'Vicuna', 'Walking Stick', 'Wallaby', 'Walrus', 'Wasp',
        'Water Beetle', 'Water Buffalo', 'Water Bug', 'Waxworm', 'Weasel', 'Whale', 'Wichetty Grub', 'Wildebeest',
        'Winkle', 'Wolf', 'Wolverine', 'Wombat', 'Wren', 'Yak', 'Zaza-Mushi', 'Zebra',
        'Other Animals'
    ];
    pet_name TEXT;
    pet_order INTEGER := 1;
BEGIN
    -- Get Pet type ID
    SELECT id INTO pet_type_id FROM public.joyer_types WHERE name = 'Pet';
    
    -- Insert all pet names
    FOREACH pet_name IN ARRAY pet_names
    LOOP
        INSERT INTO public.joyer_type_selections (joyer_type_id, name, display_order)
        VALUES (pet_type_id, pet_name, pet_order)
        ON CONFLICT (joyer_type_id, name) DO NOTHING;
        pet_order := pet_order + 1;
    END LOOP;
END $$;

-- ============================================
-- 8. Insert Royalty & Nobility Selections (23 selections)
-- ============================================
DO $$
DECLARE
    royalty_type_id UUID;
    royalty_names TEXT[] := ARRAY[
        'Baron', 'Baroness', 'Countess', 'Crown Prince', 'Crown Princess', 'Duchess', 'Duke', 'Earl',
        'Emir', 'Emperor', 'King', 'Lady', 'Lord', 'Marchioness', 'Marquis', 'Prince',
        'Princess', 'Sheikh', 'Sheikha', 'Sultan', 'Viscount', 'Viscountess', 'Other Royalty & Nobility'
    ];
    royalty_name TEXT;
    royalty_order INTEGER := 1;
BEGIN
    -- Get Royalty & Nobility type ID
    SELECT id INTO royalty_type_id FROM public.joyer_types WHERE name = 'Royalty & Nobility';
    
    -- Insert all royalty names
    FOREACH royalty_name IN ARRAY royalty_names
    LOOP
        INSERT INTO public.joyer_type_selections (joyer_type_id, name, display_order)
        VALUES (royalty_type_id, royalty_name, royalty_order)
        ON CONFLICT (joyer_type_id, name) DO NOTHING;
        royalty_order := royalty_order + 1;
    END LOOP;
END $$;

-- ============================================
-- 9. Insert Student Selections (12 selections)
-- ============================================
DO $$
DECLARE
    student_type_id UUID;
    student_data RECORD;
    student_order INTEGER := 1;
BEGIN
    -- Get Student type ID
    SELECT id INTO student_type_id FROM public.joyer_types WHERE name = 'Student';
    
    -- Insert student selections with descriptions
    FOR student_data IN 
        SELECT * FROM (VALUES
            ('Associate''s Student', NULL),
            ('Bachelor''s Student', NULL),
            ('Diploma Student', NULL),
            ('Doctoral Student', NULL),
            ('Elementary School Student', NULL),
            ('High School Student', NULL),
            ('Kindergartener', 'Refers to children (5 years).'),
            ('Master''s Student', NULL),
            ('Middle School Student', NULL),
            ('Postgraduate Diploma Student', NULL),
            ('Preschooler', 'Refers to children (3-4 years).'),
            ('Other Student', NULL)
        ) AS t(name, description)
    LOOP
        INSERT INTO public.joyer_type_selections (joyer_type_id, name, description, display_order)
        VALUES (student_type_id, student_data.name, student_data.description, student_order)
        ON CONFLICT (joyer_type_id, name) DO NOTHING;
        student_order := student_order + 1;
    END LOOP;
END $$;

