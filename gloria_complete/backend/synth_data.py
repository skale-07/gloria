"""
Synthetic data generator for Gloria test datasets.
"""
import json
import random
import os
from datetime import datetime, timedelta
from typing import List, Dict, Any
from pathlib import Path
from dataclasses import dataclass, asdict
from .config import TEST_DATA_DIR
from .prompts import Emotion, ExerciseType

# Set up logging
import logging
logger = logging.getLogger(__name__)

@dataclass
class Patient:
    id: str
    first_name: str
    last_name: str
    age: int
    gender: str
    culture: str
    languages: List[str]
    caregiver_ids: List[str]
    created_at: str

@dataclass
class Caregiver:
    id: str
    first_name: str
    last_name: str
    role: str
    created_at: str

@dataclass
class Memory:
    id: str
    patient_id: str
    title: str
    text: str
    emotion: str
    themes: List[str]
    people: List[str]
    places: List[str]
    soothing_actions: List[str]
    created_at: str

@dataclass
class DoctorNote:
    id: str
    caregiver_id: str
    patient_id: str
    date: str
    summary: str
    exercise_type: str
    assigned_date: str

class SyntheticDataGenerator:
    """Generate synthetic test data for Gloria."""
    
    def __init__(self, seed: int = 42):
        random.seed(seed)
        self.seed = seed
        
        # Cultural elements for diverse representation
        self.cultural_names = {
            'patients': [
                # Asian
                'Li Wei', 'Chen Ming', 'Yuki Tanaka', 'Park Min-jun', 'Nguyen Van Duc',
                'Akira Sato', 'Kim So-young', 'Zhang Lei', 'Hiroshi Yamamoto', 'Lee Ji-hoon',
                # European
                'Maria Rodriguez', 'Jean-Pierre Dubois', 'Anna Kowalski', 'Giuseppe Rossi',
                'Elena Petrov', 'Hans Mueller', 'Sophie Andersson', 'Lars Nielsen',
                # American
                'John Smith', 'Mary Johnson', 'Robert Williams', 'Jennifer Brown',
                'Michael Davis', 'Sarah Wilson', 'David Miller', 'Lisa Garcia',
                # African/Middle Eastern
                'Ahmed Hassan', 'Fatima Al-Zahra', 'Kwame Nkrumah', 'Aisha Ibrahim',
                'Mohammed Ali', 'Zara Okafor', 'Omar Khalil', 'Nia Johnson'
            ],
            'caregivers': [
                'Dr. Wang Mei', 'Nurse Sato Yuki', 'Dr. Kim Hyun-jin', 'Nurse Chen Li',
                'Dr. Park Sung-min', 'Nurse Nguyen Thi Mai', 'Dr. Maria Rodriguez',
                'Nurse Jean-Pierre', 'Dr. Anna Kowalski', 'Nurse Giuseppe Rossi',
                'Dr. Elena Petrov', 'Nurse Hans Mueller', 'Dr. Sophie Andersson',
                'Nurse Lars Nielsen', 'Dr. Ahmed Hassan', 'Nurse Fatima Al-Zahra'
            ]
        }
        
        self.cultural_places = [
            # Asian
            'Tokyo', 'Seoul', 'Beijing', 'Ho Chi Minh City', 'Bangkok', 'Singapore',
            'Kyoto', 'Shanghai', 'Osaka', 'Hong Kong', 'Taipei', 'Manila',
            # European
            'Paris', 'London', 'Berlin', 'Rome', 'Madrid', 'Amsterdam', 'Vienna',
            'Prague', 'Stockholm', 'Copenhagen', 'Zurich', 'Brussels',
            # American
            'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia',
            'San Antonio', 'San Diego', 'Dallas', 'San Jose', 'Austin', 'Jacksonville',
            # African/Middle Eastern
            'Cairo', 'Lagos', 'Nairobi', 'Casablanca', 'Tunis', 'Algiers',
            'Dubai', 'Riyadh', 'Tehran', 'Baghdad', 'Damascus', 'Beirut'
        ]
        
        self.cultural_foods = [
            # Asian
            'dim sum', 'sushi', 'kimchi', 'pho', 'pad thai', 'ramen', 'dumplings',
            'bubble tea', 'mochi', 'tempura', 'bulgogi', 'spring rolls',
            # European
            'pasta', 'croissant', 'paella', 'schnitzel', 'fish and chips', 'waffles',
            'bratwurst', 'goulash', 'tapas', 'fondue', 'borscht', 'pierogi',
            # American
            'hamburger', 'pizza', 'barbecue', 'apple pie', 'fried chicken', 'tacos',
            'hot dogs', 'clam chowder', 'buffalo wings', 'mac and cheese',
            # African/Middle Eastern
            'couscous', 'falafel', 'hummus', 'shawarma', 'tagine', 'injera',
            'jollof rice', 'bobotie', 'bunny chow', 'koeksisters'
        ]
        
        self.cultural_festivals = [
            # Asian
            'Chinese New Year', 'Cherry Blossom Festival', 'Chuseok', 'Tet Festival',
            'Songkran', 'Mid-Autumn Festival', 'Golden Week', 'Lunar New Year',
            # European
            'Christmas', 'Easter', 'Oktoberfest', 'Carnival', 'Midsummer', 'La Tomatina',
            'Running of the Bulls', 'Notting Hill Carnival', 'Venice Carnival',
            # American
            'Thanksgiving', 'Independence Day', 'Halloween', 'Memorial Day',
            'Labor Day', 'Martin Luther King Day', 'Presidents Day', 'Columbus Day',
            # African/Middle Eastern
            'Ramadan', 'Eid al-Fitr', 'Eid al-Adha', 'Diwali', 'Holi', 'Kwanzaa',
            'Yom Kippur', 'Hanukkah', 'Nowruz', 'Mawlid'
        ]
        
        # Core themes
        self.core_themes = [
            'family', 'work', 'love', 'loss', 'achievement', 'struggle', 'faith', 'home'
        ]
        
        # Soothing actions
        self.soothing_actions = [
            'drinking tea', 'listening to music', 'deep breathing', 'walking',
            'calling family', 'reading', 'gardening', 'meditation', 'cooking',
            'watching TV', 'petting animals', 'praying', 'journaling'
        ]
        
        # Exercise types
        self.exercise_types = ['reflection', 'memory', 'coping', 'routine']
        
        # Memory templates
        self.memory_templates = [
            "I remembered {memory_detail} and it made me feel {emotion_context}.",
            "Thinking about {memory_detail} brought back {emotion_context} feelings.",
            "Someone mentioned {memory_detail} and I felt {emotion_context}.",
            "I had a dream about {memory_detail} and woke up feeling {emotion_context}.",
            "While {activity}, I thought about {memory_detail} and felt {emotion_context}.",
            "That {memory_detail} was so important to me. It made me feel {emotion_context}.",
            "I often think about {memory_detail}. It always makes me feel {emotion_context}."
        ]

    def generate_patients(self, count: int = 12) -> List[Patient]:
        """Generate synthetic patients."""
        patients = []
        
        for i in range(count):
            # Diverse cultural backgrounds
            cultural_backgrounds = [
                'Chinese', 'Japanese', 'Korean', 'Vietnamese', 'Thai', 'Filipino',
                'Spanish', 'French', 'German', 'Italian', 'Polish', 'Russian',
                'American', 'Canadian', 'British', 'Australian', 'Mexican',
                'Egyptian', 'Nigerian', 'Moroccan', 'Lebanese', 'Iranian', 'Indian'
            ]
            
            name = random.choice(self.cultural_names['patients'])
            first_name, last_name = name.split(' ', 1) if ' ' in name else (name, f"Patient{i+1}")
            cultural_background = random.choice(cultural_backgrounds)
            
            patient = Patient(
                id=f"patient_{i+1:03d}",
                first_name=first_name,
                last_name=last_name,
                age=random.randint(65, 85),
                gender=random.choice(['male', 'female', 'other']),
                culture=cultural_background,
                languages=[cultural_background.lower()] + (['english'] if cultural_background != 'American' else []),
                caregiver_ids=[f"caregiver_{(i % 6) + 1:03d}"],
                created_at=self._random_date().isoformat()
            )
            patients.append(patient)
        
        return patients

    def generate_caregivers(self, count: int = 6) -> List[Caregiver]:
        """Generate synthetic caregivers."""
        caregivers = []
        roles = ['Doctor', 'Nurse', 'Therapist', 'Social Worker']
        
        for i in range(count):
            name = random.choice(self.cultural_names['caregivers'])
            first_name, last_name = name.split(' ', 1) if ' ' in name else (name, f"Caregiver{i+1}")
            
            caregiver = Caregiver(
                id=f"caregiver_{i+1:03d}",
                first_name=first_name,
                last_name=last_name,
                role=random.choice(roles),
                created_at=self._random_date().isoformat()
            )
            caregivers.append(caregiver)
        
        return caregivers

    def generate_memories(self, patients: List[Patient], count_per_patient: int = 20) -> List[Memory]:
        """Generate synthetic memories."""
        memories = []
        memory_id = 1
        
        for patient in patients:
            # Create a "peak year" for this patient
            peak_year = random.choice(['1974', '1985', '1992', '2000', '2010'])
            
            for i in range(random.randint(count_per_patient - 5, count_per_patient + 5)):
                emotion = random.choice(list(Emotion))
                
                # Focus on 1-2 core themes per memory
                core_theme_count = random.choices([1, 2], weights=[70, 30])[0]
                themes = random.sample(self.core_themes, core_theme_count)
                
                # Generate people and places
                people = random.sample(['family', 'friends', 'colleagues', 'neighbors'], random.randint(1, 2))
                places = random.sample(self.cultural_places + ['home', 'hospital', 'park', 'restaurant'], random.randint(1, 2))
                
                # Generate soothing actions (optional)
                soothing_actions = []
                if random.random() < 0.4:
                    soothing_actions = random.sample(self.soothing_actions, random.randint(1, 2))
                
                # Generate memory text
                text = self._generate_memory_text(patient, emotion, themes, people, places)
                
                memory = Memory(
                    id=f"memory_{memory_id:06d}",
                    patient_id=patient.id,
                    title=self._generate_memory_title(emotion, themes),
                    text=text,
                    emotion=emotion.value,
                    themes=themes,
                    people=people,
                    places=places,
                    soothing_actions=soothing_actions,
                    created_at=self._random_date().isoformat()
                )
                memories.append(memory)
                memory_id += 1
        
        return memories

    def generate_doctor_notes(self, caregivers: List[Caregiver], patients: List[Patient]) -> List[DoctorNote]:
        """Generate synthetic doctor notes."""
        notes = []
        note_id = 1
        
        for patient in patients:
            # Generate 2-4 notes per patient
            for i in range(random.randint(2, 4)):
                caregiver = random.choice(caregivers)
                
                note = DoctorNote(
                    id=f"note_{note_id:06d}",
                    caregiver_id=caregiver.id,
                    patient_id=patient.id,
                    date=self._random_date().isoformat(),
                    summary=self._generate_note_summary(patient),
                    exercise_type=random.choice(self.exercise_types),
                    assigned_date=self._random_date().isoformat()
                )
                notes.append(note)
                note_id += 1
        
        return notes

    def _generate_memory_text(self, patient: Patient, emotion: Emotion, themes: List[str], 
                             people: List[str], places: List[str]) -> str:
        """Generate memory text."""
        template = random.choice(self.memory_templates)
        
        # Create memory details based on themes
        memory_details = []
        
        if 'family' in themes:
            memory_details.append("a moment with family")
        elif 'work' in themes:
            memory_details.append("a work experience")
        elif 'love' in themes:
            memory_details.append("a loving moment")
        elif 'loss' in themes:
            memory_details.append("a difficult time")
        elif 'achievement' in themes:
            memory_details.append("a proud accomplishment")
        elif 'struggle' in themes:
            memory_details.append("a challenging period")
        elif 'faith' in themes:
            memory_details.append("a spiritual moment")
        elif 'home' in themes:
            memory_details.append("being at home")
        else:
            memory_details.append("a meaningful moment")
        
        memory_detail = random.choice(memory_details)
        
        # Emotion context
        emotion_contexts = {
            Emotion.HAPPY: 'warm and joyful',
            Emotion.SAD: 'nostalgic and melancholic',
            Emotion.PROUD: 'accomplished and satisfied',
            Emotion.ANGRY: 'frustrated and upset',
            Emotion.EMBARRASSED: 'awkward and self-conscious',
            Emotion.CALM: 'peaceful and relaxed',
            Emotion.ANXIOUS: 'worried and tense'
        }
        
        emotion_context = emotion_contexts.get(emotion, 'mixed')
        
        # Generate the text
        if "{activity}" in template:
            activities = ["walking", "sitting", "cooking", "reading", "gardening"]
            activity = random.choice(activities)
            text = template.format(
                memory_detail=memory_detail,
                emotion_context=emotion_context,
                activity=activity
            )
        else:
            text = template.format(
                memory_detail=memory_detail,
                emotion_context=emotion_context
            )
        
        # Add cultural context for non-Western patients
        if patient.culture not in ['American', 'Canadian', 'British', 'Australian'] and random.random() < 0.3:
            cultural_additions = [
                f" It reminded me of {random.choice(self.cultural_festivals)}.",
                f" The atmosphere was like back in {random.choice(self.cultural_places)}.",
                f" It felt like home, with the familiar {random.choice(self.cultural_foods)}."
            ]
            text += random.choice(cultural_additions)
        
        return text

    def _generate_memory_title(self, emotion: Emotion, themes: List[str]) -> str:
        """Generate memory title."""
        theme_str = ", ".join(themes[:2])
        return f"Memory about {theme_str}"

    def _generate_note_summary(self, patient: Patient) -> str:
        """Generate note summary."""
        summaries = [
            f"Patient {patient.first_name} showed improvement in mood and engagement.",
            f"Discussed coping strategies with {patient.first_name} during session.",
            f"Patient {patient.first_name} expressed concerns about memory recall.",
            f"Positive interaction with {patient.first_name}, good progress noted.",
            f"Patient {patient.first_name} needs additional support with daily routines."
        ]
        return random.choice(summaries)

    def _random_date(self) -> datetime:
        """Generate random date within last 3 years."""
        end_date = datetime.now()
        start_date = end_date - timedelta(days=3*365)
        random_days = random.randint(0, (end_date - start_date).days)
        return start_date + timedelta(days=random_days)

    def save_data(self, output_dir: str = None):
        """Generate and save all synthetic data."""
        output_dir = output_dir or TEST_DATA_DIR
        Path(output_dir).mkdir(exist_ok=True)
        
        logger.info(f"Generating synthetic data with seed {self.seed}")
        
        # Generate data
        patients = self.generate_patients()
        caregivers = self.generate_caregivers()
        memories = self.generate_memories(patients)
        notes = self.generate_doctor_notes(caregivers, patients)
        
        # Save as JSONL files
        self._save_jsonl(patients, f"{output_dir}/patients.jsonl")
        self._save_jsonl(caregivers, f"{output_dir}/caregivers.jsonl")
        self._save_jsonl(memories, f"{output_dir}/memories.jsonl")
        self._save_jsonl(notes, f"{output_dir}/doctor_notes.jsonl")
        
        logger.info(f"Generated {len(patients)} patients, {len(caregivers)} caregivers, "
                   f"{len(memories)} memories, {len(notes)} doctor notes")
        logger.info(f"Data saved to {output_dir}/")

    def _save_jsonl(self, data: List[Any], filename: str):
        """Save data as JSONL file."""
        with open(filename, 'w', encoding='utf-8') as f:
            for item in data:
                json.dump(asdict(item), f, ensure_ascii=False)
                f.write('\n')

def main():
    """Main function to generate synthetic data."""
    import argparse
    
    parser = argparse.ArgumentParser(description='Generate synthetic Gloria test data')
    parser.add_argument('--seed', type=int, default=42, help='Random seed for reproducibility')
    parser.add_argument('--output-dir', default=TEST_DATA_DIR, help='Output directory for data files')
    parser.add_argument('--patients', type=int, default=12, help='Number of patients to generate')
    
    args = parser.parse_args()
    
    generator = SyntheticDataGenerator(seed=args.seed)
    generator.save_data(args.output_dir)

if __name__ == "__main__":
    main()
