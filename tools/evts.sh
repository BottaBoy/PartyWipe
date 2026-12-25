#!/bin/bash
# Essais des événements en parallèle (3 à la fois). Usage : tools/evts.sh MINUTE FOIS OR JOUEURS
printf '%s\n' poule,cage oeuf tombes procession,feufollet demonmoyen belze | xargs -P3 -I{} npx tsx tools/evenements.mts "$1" "$2" "$3" "$4" {}
