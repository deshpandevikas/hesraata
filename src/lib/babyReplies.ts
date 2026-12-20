// What the baby says after each guess, in North Karnataka Kannada and in
// English. The Kannada was written with the parents and is not a word-for-word
// translation; change it only with them. The baby jokes about itself, never
// about the reader, and the two parents get the same wording.
import type { BilingualLine } from './language'

export type Question = 'sex' | 'firstWord' | 'looksLike' | 'stricter' | 'spoils' | 'birthTime' | 'hair' | 'weight' | 'date'

export const DEFAULT_REPLY: BilingualLine = {
  en: "Take a guess! I won't tell anyone. I can't talk yet.",
  kn: 'ಊಹಿಸ್ರಿ, ನಾ ಯಾರಿಗೂ ಹೇಳಂಗಿಲ್ಲ. ಇನ್ನೂ ಮಾತಾಡ್ಲಿಕ್ಕೆ ಬರಂಗಿಲ್ಲ!',
}

// Every question with every kind of answer, so a test can check each one.
export const ALL_ANSWERS: [Question, string | number][] = [
  ['sex', 'boy'], ['sex', 'girl'],
  ['firstWord', 'amma'], ['firstWord', 'appa'],
  ['looksLike', 'mom'], ['looksLike', 'dad'],
  ['stricter', 'mom'], ['stricter', 'dad'],
  ['spoils', 'mom'], ['spoils', 'dad'],
  ['birthTime', 'day'], ['birthTime', 'night'],
  ['hair', 'lots'], ['hair', 'little'],
  ['weight', 'under'], ['weight', 'middle'], ['weight', 'over'],
  ['date', '2027-02-20'], ['date', '2027-03-01'], ['date', '2027-03-10'],
]

// `due` is the due date as YYYY-MM-DD. The baby calls the parents Amma and
// Appa, never by name.
export function babyReply(question: Question, answer: string | number, due: string): BilingualLine {
  const amma = answer === 'mom'
  switch (question) {
    case 'sex':
      return answer === 'boy'
        ? { en: "A boy? Maybe... You'll find out when I arrive!", kn: 'ಹುಡುಗ ಅಂತೀರಿ? ಇರಬಹುದು... ಬಂದ ಮ್ಯಾಲೇ ಗೊತ್ತಾಗ್ತದ!' }
        : { en: "A girl? Maybe... You'll find out when I arrive!", kn: 'ಹುಡುಗಿ ಅಂತೀರಿ? ಇರಬಹುದು... ಬಂದ ಮ್ಯಾಲೇ ಗೊತ್ತಾಗ್ತದ!' }
    case 'firstWord':
      return answer === 'amma'
        ? { en: "Amma first. Appa, please don't cry.", kn: 'ಮೊದಲ ಶಬ್ದ "ಅಮ್ಮ". ಅಪ್ಪಾ, ಬ್ಯಾಸರ ಮಾಡ್ಕೋಬ್ಯಾಡ!' }
        : { en: "Appa first. Amma, please don't cry.", kn: 'ಮೊದಲ ಶಬ್ದ "ಅಪ್ಪ". ಅಮ್ಮಾ, ಬ್ಯಾಸರ ಮಾಡ್ಕೋಬ್ಯಾಡ!' }
    // Kannada verbs change for he and she, so each parent has a full line.
    case 'looksLike':
      return amma
        ? { en: "Amma's face? Fine, but I'm keeping my own cheeks.", kn: 'ಅಮ್ಮನ್ಹಂಗ ಕಾಣ್ತೀನಿ? ಆದ್ರ ಗಲ್ಲ ಮಾತ್ರ ನಂದ!' }
        : { en: "Appa's face? Fine, but I'm keeping my own cheeks.", kn: 'ಅಪ್ಪನ್ಹಂಗ ಕಾಣ್ತೀನಿ? ಆದ್ರ ಗಲ್ಲ ಮಾತ್ರ ನಂದ!' }
    case 'stricter':
      return amma
        ? { en: "Amma is strict? Noted. I'll do my mischief at Ajji's house.", kn: 'ಅಮ್ಮ ಸ್ಟ್ರಿಕ್ಟ್ ಅಂತೀರಿ? ಆತು, ನನ್ನ ಕಿತಾಪತಿ ಎಲ್ಲಾ ಅಜ್ಜಿ ಮನ್ಯಾಗ!' }
        : { en: "Appa is strict? Noted. I'll do my mischief at Ajji's house.", kn: 'ಅಪ್ಪ ಸ್ಟ್ರಿಕ್ಟ್ ಅಂತೀರಿ? ಆತು, ನನ್ನ ಕಿತಾಪತಿ ಎಲ್ಲಾ ಅಜ್ಜಿ ಮನ್ಯಾಗ!' }
    case 'spoils':
      return amma
        ? { en: 'Amma spoils me? Perfect. I already have a list.', kn: 'ಅಮ್ಮ ಮುದ್ದು ಮಾಡ್ತಾಳ? ಛಲೋ ಆತು, ನನ್ನ ಲಿಸ್ಟ್ ರೆಡಿ ಅದ!' }
        : { en: 'Appa spoils me? Perfect. I already have a list.', kn: 'ಅಪ್ಪ ಮುದ್ದು ಮಾಡ್ತಾನ? ಛಲೋ ಆತು, ನನ್ನ ಲಿಸ್ಟ್ ರೆಡಿ ಅದ!' }
    case 'birthTime':
      return answer === 'day'
        ? { en: "Daytime. I'm not waking anyone up. Yet.", kn: 'ಹಗಲೊತ್ತು. ಯಾರ ನಿದ್ದಿನೂ ಕೆಡಸಂಗಿಲ್ಲ... ಸದ್ಯಕ್ಕ!' }
        : { en: 'Night, obviously. Sleep is for grown-ups.', kn: 'ರಾತ್ರಿ, ಮತ್ತೇನು! ನಿದ್ದಿ ದೊಡ್ಡವರಿಗೆ, ನನಗಲ್ಲ.' }
    case 'hair':
      return answer === 'lots'
        ? { en: 'Lots of hair? Time to get the coconut oil ready!', kn: 'ಭಾಳ ಕೂದಲ? ಕೊಬ್ಬರಿ ಎಣ್ಣಿ ರೆಡಿ ಇಡ್ರಿ!' }
        : { en: 'Bald and proud. Very low maintenance.', kn: 'ಕೂದಲ ಇಲ್ಲ? ಬಾಚಣಿಕಿ ಖರ್ಚು ಉಳೀತು!' }
    case 'weight':
      if (answer === 'under') return { en: 'Small, but my cry will be full size.', kn: 'ಸಣ್ಣ ಇದ್ದೀನಿ ಅಂತ ಹಗುರ ತಿಳ್ಕೋಬ್ಯಾಡ್ರಿ, ಗದ್ಲ ಭಾಳ ಮಾಡ್ತೀನಿ!' }
      if (answer === 'middle') return { en: 'Just right. Not too heavy for Ajji to carry around!', kn: 'ಕರೆಕ್ಟ್ ಸೈಜ್ ಇದ್ದೀನಿ, ಎತ್ಕೊಳ್ಳಿಕ್ಕೆ ಈಜಿ!' }
      return { en: 'Heavy? Blame all the ghee Amma ate.', kn: 'ಭಾರ? ಎಲ್ಲಾ ಅಮ್ಮ ತುಪ್ಪ ತಿಂದದ್ದರ ಫಲ!' }
    case 'date': {
      const day = String(answer)
      if (day < due) return { en: "Early? I don't want to miss the party.", kn: 'ಲಗೂನ? ಪಾರ್ಟಿ ತಪ್ಪಿಸ್ಕೊಳ್ಳಿಕ್ಕೆ ನನಗ ಮನಸಿಲ್ಲ!' }
      if (day === due) return { en: 'On the due date. The first one in this family to be on time.', kn: 'ಸರಿಯಾದ ದಿನಕ್ಕ! ನಮ್ಮ ಮನಿತನದಾಗ ಟೈಮಿಗೆ ಬರೋದು ಇದ ಮೊದಲ ಸಲ!' }
      return { en: "Late? I'm on Indian Standard Time.", kn: 'ತಡ? ಮದುವಿಗೆ ಹೋದಂಗ, ತಡ ಮಾಡೇ ಬರತೀನಿ!' }
    }
  }
}

// What the baby says when it tries on a name someone typed. Each name box has
// its own line, so the same box always gives the same one. The lines never
// judge the name and work for a boy or a girl name. {name} is the name typed.
export const NAME_REACTIONS: { en: string; kn: string }[] = [
  { en: "{name}... Does anyone in our family have that name? I don't know anyone yet!", kn: '{name}... ನಮ್ಮ ಮನ್ಯಾಗ ಯಾರದರ ಈ ಹೆಸರ ಅದ ಏನು? ನನಗ ಇನ್ನೂ ಯಾರೂ ಗೊತ್ತಿಲ್ಲ!' },
  { en: "{name}... How is that spelled? I can't read yet!", kn: '{name}... ಸ್ಪೆಲ್ಲಿಂಗ್ ಏನ್ ಇದರದು? ನನಗ ಇನ್ನೂ ಓದ್ಲಿಕ್ಕೆ ಬರಂಗಿಲ್ಲ!' },
  { en: "{name}... Say it slowly once more? I'm new to words!", kn: '{name}... ಇನ್ನೊಮ್ಮೆ ಸಾವಕಾಶ ಹೇಳ್ರಿ? ನನಗ ಶಬ್ದ ಎಲ್ಲಾ ಹೊಸಾವ!' },
]

// `box` is the name box, counting from 0. The name goes in as plain text.
export function nameReaction(typed: string, box: number): BilingualLine {
  const line = NAME_REACTIONS[box % NAME_REACTIONS.length]
  // "shiva" shows as "Shiva!". Only this line; the entry keeps what they typed.
  const name = typed.charAt(0).toUpperCase() + typed.slice(1)
  return { en: line.en.split('{name}').join(name), kn: line.kn.split('{name}').join(name) }
}
