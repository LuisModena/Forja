'use strict';
/* Biblioteca de exercícios — formato: "Nome|equipamento|tipo"
   equipamento: barra, halter, maquina, cabo, smith, peso (corporal), outro
   tipo (opcional): reps (padrão) | cardio (minutos + km) | time (segundos) */

const CATS = [
  { id: 'peito',      name: 'Peito',        color: '#FF5E5E' },
  { id: 'costas',     name: 'Costas',       color: '#3DA9FF' },
  { id: 'ombros',     name: 'Ombros',       color: '#FFB020' },
  { id: 'biceps',     name: 'Bíceps',       color: '#B46BFF' },
  { id: 'triceps',    name: 'Tríceps',      color: '#FF6BD5' },
  { id: 'antebraco',  name: 'Antebraço',    color: '#9C8CFF' },
  { id: 'quadriceps', name: 'Quadríceps',   color: '#2EE6A8' },
  { id: 'posterior',  name: 'Posterior',    color: '#19C3B8' },
  { id: 'gluteos',    name: 'Glúteos/Quadril', color: '#FF8A4C' },
  { id: 'panturrilha',name: 'Panturrilha',  color: '#7FD6FF' },
  { id: 'abdomen',    name: 'Abdômen/Core', color: '#E6E65A' },
  { id: 'cardio',     name: 'Cardio',       color: '#B6FF3B' },
];

const EQUIP = {
  barra: 'Barra', halter: 'Halteres', maquina: 'Máquina', cabo: 'Cabo/Polia',
  smith: 'Smith', peso: 'Peso corporal', outro: 'Outro',
};

const RAW_EX = {
  peito: [
    'Supino reto (barra)|barra', 'Supino reto (halteres)|halter', 'Supino inclinado (barra)|barra',
    'Supino inclinado (halteres)|halter', 'Supino declinado (barra)|barra', 'Supino declinado (halteres)|halter',
    'Supino reto (máquina)|maquina', 'Supino inclinado (máquina)|maquina', 'Supino reto (Smith)|smith',
    'Supino inclinado (Smith)|smith', 'Chest press articulado|maquina', 'Crucifixo reto (halteres)|halter',
    'Crucifixo inclinado (halteres)|halter', 'Crucifixo máquina (peck deck)|maquina', 'Crossover polia alta|cabo',
    'Crossover polia média|cabo', 'Crossover polia baixa|cabo', 'Flexão de braço|peso',
    'Paralelas (ênfase peito)|peso', 'Pullover (halter)|halter',
  ],
  costas: [
    'Barra fixa pronada|peso', 'Barra fixa supinada|peso', 'Barra graviton (assistida)|maquina',
    'Puxada frontal aberta|cabo', 'Puxada frontal (triângulo)|cabo', 'Puxada supinada|cabo',
    'Puxada unilateral|cabo', 'Pulldown braços estendidos|cabo', 'Remada curvada (barra)|barra',
    'Remada curvada supinada|barra', 'Remada Pendlay|barra', 'Remada unilateral (serrote)|halter',
    'Remada baixa (triângulo)|cabo', 'Remada baixa aberta|cabo', 'Remada cavalinho (T-bar)|barra',
    'Remada articulada|maquina', 'Remada no Smith|smith', 'Remada invertida|peso',
    'Hiperextensão lombar|peso', 'Encolhimento (barra)|barra', 'Encolhimento (halteres)|halter',
  ],
  ombros: [
    'Desenvolvimento militar (barra)|barra', 'Desenvolvimento (halteres)|halter', 'Desenvolvimento (máquina)|maquina',
    'Desenvolvimento (Smith)|smith', 'Desenvolvimento Arnold|halter', 'Push press|barra',
    'Elevação lateral (halteres)|halter', 'Elevação lateral (cabo)|cabo', 'Elevação lateral (máquina)|maquina',
    'Elevação frontal (halteres)|halter', 'Elevação frontal (barra)|barra', 'Elevação frontal (anilha)|outro',
    'Crucifixo inverso (halteres)|halter', 'Crucifixo inverso (máquina)|maquina', 'Face pull|cabo',
    'Remada alta (barra)|barra', 'Remada alta (cabo)|cabo',
  ],
  biceps: [
    'Rosca direta (barra reta)|barra', 'Rosca direta (barra W)|barra', 'Rosca alternada (halteres)|halter',
    'Rosca martelo|halter', 'Rosca concentrada|halter', 'Rosca Scott (barra W)|barra',
    'Rosca Scott (máquina)|maquina', 'Rosca Scott unilateral (halter)|halter', 'Rosca inclinada (halteres)|halter',
    'Rosca na polia baixa|cabo', 'Rosca martelo na corda|cabo', 'Rosca bayesian (cabo)|cabo',
    'Rosca spider|halter', 'Rosca 21|barra',
  ],
  triceps: [
    'Tríceps pulley (barra)|cabo', 'Tríceps corda|cabo', 'Tríceps unilateral (cabo)|cabo',
    'Tríceps francês na polia|cabo', 'Tríceps testa (barra W)|barra', 'Tríceps testa (halteres)|halter',
    'Tríceps francês (halter)|halter', 'Tríceps coice (halter)|halter', 'Tríceps máquina|maquina',
    'Supino fechado|barra', 'Tríceps banco|peso', 'Paralelas (ênfase tríceps)|peso',
  ],
  antebraco: [
    'Rosca punho|barra', 'Rosca punho inversa|barra', 'Rosca inversa (barra)|barra',
    'Caminhada do fazendeiro|halter',
  ],
  quadriceps: [
    'Agachamento livre (barra)|barra', 'Agachamento frontal|barra', 'Agachamento no Smith|smith',
    'Agachamento hack|maquina', 'Agachamento pêndulo|maquina', 'Agachamento goblet|halter',
    'Agachamento búlgaro|halter', 'Leg press 45°|maquina', 'Leg press horizontal|maquina',
    'Cadeira extensora|maquina', 'Afundo (halteres)|halter', 'Passada / avanço caminhando|halter',
    'Subida no banco (step-up)|halter', 'Sissy squat|peso', 'Belt squat|maquina',
  ],
  posterior: [
    'Mesa flexora|maquina', 'Cadeira flexora|maquina', 'Flexora em pé (unilateral)|maquina',
    'Stiff (barra)|barra', 'Stiff (halteres)|halter', 'Levantamento terra romeno|barra',
    'Levantamento terra|barra', 'Levantamento terra sumô|barra', 'Good morning|barra', 'Nordic curl|peso',
  ],
  gluteos: [
    'Elevação pélvica (barra)|barra', 'Elevação pélvica (máquina)|maquina', 'Ponte de glúteo|peso',
    'Glúteo na polia (coice)|cabo', 'Glúteo máquina (kickback)|maquina', 'Cadeira abdutora|maquina',
    'Cadeira adutora|maquina', 'Abdução na polia|cabo', 'Agachamento sumô (halter)|halter',
  ],
  panturrilha: [
    'Panturrilha em pé (máquina)|maquina', 'Panturrilha sentado|maquina', 'Panturrilha no leg press|maquina',
    'Panturrilha no Smith|smith', 'Panturrilha unilateral (halter)|halter',
  ],
  abdomen: [
    'Abdominal supra (crunch)|peso', 'Abdominal na polia|cabo', 'Abdominal máquina|maquina',
    'Abdominal infra|peso', 'Elevação de pernas suspenso|peso', 'Abdominal oblíquo|peso',
    'Abdominal bicicleta|peso', 'Roda abdominal|outro', 'Russian twist|outro', 'Pallof press|cabo',
    'Prancha|peso|time', 'Prancha lateral|peso|time',
  ],
  cardio: [
    'Esteira|maquina|cardio', 'Corrida (rua)|peso|cardio', 'Bicicleta ergométrica|maquina|cardio',
    'Elíptico|maquina|cardio', 'Escada (stair climber)|maquina|cardio', 'Remo ergômetro|maquina|cardio',
    'Air bike|maquina|cardio', 'Pular corda|outro|cardio', 'HIIT|outro|cardio',
  ],
};

function slugify(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

const EXERCISES = [];
for (const cat of Object.keys(RAW_EX)) {
  for (const line of RAW_EX[cat]) {
    const [name, eq, kind] = line.split('|');
    EXERCISES.push({ id: cat + '-' + slugify(name), name, cat, eq, kind: kind || 'reps' });
  }
}
