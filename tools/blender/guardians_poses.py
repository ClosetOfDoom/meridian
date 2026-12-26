# Skrajne pozy do sprawdzenia wag (stopnie wokol osi modelu glTF: x pochylenie w przod +, y obrot w lewo +, z przechyl w lewo -).
POSES = {
 'orion': {
  'skret': {'Helm': (12, 40, 0), 'Neck': (5, 15, 0), 'Chest': (4, 14, 0), 'Cape2': (14, 0, 4), 'CapeL': (12, 0, 4), 'CapeR': (12, 0, 4)},
  'ramiona': {'ArmR': (-55, 0, -14), 'ForeR': (-45, 0, 0), 'Grip': (0, 25, 0), 'ArmL': (-30, 0, 16), 'ForeL': (-25, 0, 0), 'Helm': (-8, -25, 0)},
  'krok': {'ThighL': (-32, 0, 0), 'ShinL': (38, 0, 0), 'FootL': (-6, 0, 0), 'ThighR': (18, 0, 0), 'ShinR': (12, 0, 0), 'Tab1': (-16, 0, 0), 'Tab2': (10, 0, 0), 'Spine': (6, 0, 0)},
 },
 'polaris': {
  'glowa': {'Head': (10, 28, 10), 'EarL': (0, 0, -20), 'EarR': (0, 0, 20), 'Chest': (4, 10, 0)},
  'lapki': {'ArmR': (-28, 0, -6), 'ForeR': (-14, 0, 0), 'Lantern': (18, 0, 8), 'ArmL': (-45, 0, 30), 'ForeL': (-30, 0, 0)},
  'krok': {'ThighL': (-30, 0, 0), 'ShinL': (28, 0, 0), 'ThighR': (14, 0, 0), 'Spine': (6, 0, 4)},
 },
 'crux': {
  'glowa': {'Head': (14, 32, 0), 'Neck': (4, 10, 0), 'Chest': (3, 10, 0)},
  'gest': {'ArmL': (-20, 0, 18), 'ForeL': (-10, 45, 0), 'HandL': (0, 20, 0), 'SleeveL': (14, -30, 0)},
  'krok': {'ThighL': (-20, 0, 0), 'ShinL': (18, 0, 0), 'ThighR': (12, 0, 0), 'ShinR': (6, 0, 0), 'Mantle': (10, 0, 0)},
 },
 'cygnus': {
  'szyja': {'Neck': (8, 14, 0), 'Neck2': (8, 16, 0), 'Neck3': (6, 14, 0), 'Neck4': (6, 14, 0), 'Beak': (8, 10, 0)},
  'skrzydla': {'Wing1': (0, 0, 32), 'Wing1b': (0, 0, 14), 'Tips1': (0, 0, 24), 'WingL1': (0, 0, -32), 'WingL1b': (0, 0, -14), 'TipsL1': (0, 0, -24), 'Neck': (-10, 0, 0)},
  'krok': {'ThighL': (-28, 0, 0), 'ShinL': (30, 0, 0), 'FootL': (-2, 0, 0), 'ThighR': (16, 0, 0), 'Tail': (-14, 0, 0), 'Tail2': (-10, 0, 0)},
 },
 'leo': {
  'glowa': {'Neck': (0, 24, 0), 'Head': (12, 26, 6), 'Tail': (0, 20, 0), 'Tail2': (0, 20, 0), 'Tail3': (0, 16, 0), 'Tail4': (-20, 0, 0)},
  'krok': {'ArmL': (-28, 0, 0), 'ForeL': (34, 0, 0), 'FootL': (20, 0, 0), 'ArmR': (18, 0, 0), 'ThighL': (14, 0, 0), 'ThighR': (-26, 0, 0), 'ShinR': (18, 0, 0), 'HockR': (-14, 0, 0)},
  'opad': {'Chest': (10, 0, 0), 'Neck': (18, 0, 0), 'Head': (8, 0, 0), 'Spine': (-6, 10, 0)},
 },
 'rider': {
  'glowy': {'Neck': (14, 10, 0), 'Neck2': (10, 14, 0), 'Head': (8, 12, 0), 'RHead': (6, 34, 0), 'RChest': (2, 12, 0), 'Tail': (0, 0, 14), 'Tail2': (0, 0, 14)},
  'gest': {'RArmR': (-22, 0, -16), 'RForeR': (-26, 10, 0), 'RArmL': (-14, 0, 14), 'RForeL': (-20, 0, 0), 'RCloak': (14, 0, 0), 'RCloak2': (12, 0, 0), 'Lantern': (0, 0, -18)},
  'krok': {'ArmL': (20, 0, 0), 'ForeL': (-24, 0, 0), 'ArmR': (-22, 0, 0), 'ForeR': (24, 0, 0), 'ThighL': (-20, 0, 0), 'ShinL': (18, 0, 0), 'ThighR': (14, 0, 0), 'HockR': (-12, 0, 0)},
 },
 'ursa': {
  'glowa': {'Head': (10, 30, 6), 'Neck': (4, 12, 0), 'Chest': (6, 8, 0)},
  'lapy': {'ArmL': (-24, 0, 10), 'ForeL': (-20, 0, 0), 'Paw1': (20, 0, 0), 'ArmR': (-10, 0, -10), 'Head': (-14, 0, 0), 'Spine': (4, 0, 0)},
 },
 'cassio': {
  'glowa': {'Head': (8, 34, 6), 'Neck': (2, 8, 0), 'Chest': (3, 8, 0), 'Hair': (6, -10, 0)},
  'dlon': {'ArmL': (-26, 0, 10), 'ForeL': (-50, 0, 0), 'Sleeve1': (-10, 0, 0), 'Head': (-8, -16, 0)},
 },
 'lyra': {
  'glowa': {'Head': (14, 28, 8), 'Neck': (4, 8, 0), 'Chest': (4, 8, 0)},
  'gra': {'ArmR': (-10, 0, 0), 'ForeR': (0, 0, 16), 'Strum': (0, 0, 24), 'ArmL': (4, 0, 0), 'ForeL': (-10, 0, 0), 'Lute': (0, 0, 4), 'Head': (-8, -14, 0)},
 },
}
