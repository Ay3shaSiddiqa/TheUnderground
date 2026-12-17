package underground.survival;

/** A data-driven catalogue using typed Java records; no script engine required. */
final class EventCatalog {

    record Choice(String label, int required, int cost, int food, int water,
                  int morale, int health, int delayedId, int delay,
                  String animation) {}

    record Event(int id, String name, String description, int from, int until,
                 int probability, boolean repeatable, Choice yes, Choice no) {}

    private static Choice c(String l, int req, int cost, int f, int w,
                            int m, int h, int next, int delay, String a) {
        return new Choice(l, req, cost, f, w, m, h, next, delay, a);
    }

    private static Choice ignore(int f, int w, int m, int h) {
        return c("Ignore / decline", 0, 0, f, w, m, h, 0, 0, "SAD");
    }

    private static Event e(int id, String n, String d, int from, int until,
                           int p, boolean r, Choice y, Choice no) {
        return new Event(id, n, d, from, until, p, r, y, no);
    }

    // Sorted IDs. Positive probability is a relative weight, zero is conditional or delayed.
    static final Event[] ALL = {

        e(1, "Uninvited guests", "Roaches gather near the food shelf.",
                2, 30, 20, true,
                c("Use spray", 11, 1, 0, 0, 5, 0, 0, 0, "USING_BUG_SPRAY"),
                c("Ignore", 0, 0, 0, 0, -3, 0, 32, 3, "SAD")),

        e(2, "Rat raid", "Rats are nibbling through the supplies.",
                3, 30, 18, true,
                c("Set catcher", 10, 0, 0, 0, 3, 0, 0, 0, "CATCHING_RAT"),
                c("Ignore", 0, 0, 0, 0, -2, 0, 33, 2, "SAD")),

        e(3, "Behind the wall", "A scratching sound echoes through the room.",
                2, 30, 12, true,
                c("Inspect with flashlight", 12, 0, 1, 0, 2, 0, 0, 0, "FLASHLIGHT"),
                ignore(0, 0, -4, 0)),

        e(4, "Cloudy water", "A container of water looks suspicious.",
                4, 30, 15, true,
                c("Discard it", 2, 1, 0, 0, 0, 0, 0, 0, "DISCARD"),
                ignore(0, 0, 0, -8)),

        e(5, "Fever", "Someone is coughing and feverish.",
                3, 30, 0, true,
                c("Treat illness", 3, 1, 0, 0, 3, 10, 0, 0, "HEALING"),
                c("Wait", 0, 0, 0, 0, -5, -5, 34, 2, "SAD")),

        e(6, "Small injury", "A survivor trips over a crate.",
                2, 30, 15, true,
                c("Read first-aid handbook", 14, 0, 0, 0, 2, 0, 0, 0, "READING"),
                ignore(0, 0, 0, -8)),

        e(7, "Cabin fever", "The family is tired of the same routine.",
                3, 30, 20, true,
                c("Play board games", 9, 0, 0, 0, 15, 0, 0, 0, "PLAYING_BOARD_GAME"),
                ignore(0, 0, -7, 0)),

        e(8, "Argument", "Two family members start arguing.",
                4, 30, 18, true,
                c("Play cards together", 15, 0, 0, 0, 12, 0, 0, 0, "PLAYING_CARDS"),
                c("Let it pass", 0, 0, 0, 0, -12, 0, 0, 0, "FIGHTING")),

        e(9, "A knock", "A visitor asks for a small meal.",
                5, 20, 15, false,
                c("Share food", 1, 2, 0, 0, 5, 0, 22, 4, "DOOR"),
                ignore(0, 0, -2, 0)),

        e(10, "Trader", "A traveller offers water in exchange for food.",
                5, 25, 15, true,
                c("Trade", 1, 2, 0, 3, 2, 0, 26, 4, "TRADE"),
                ignore(0, 0, 0, 0)),

        e(11, "Unknown package", "A small parcel sits by the hatch.",
                4, 30, 15, true,
                c("Inspect parcel", 12, 0, 2, 1, 0, 0, 0, 0, "FLASHLIGHT"),
                ignore(0, 0, 0, 0)),

        e(12, "Stuffy shelter", "The ventilation sounds wrong.",
                5, 30, 12, true,
                c("Clear obstruction", 6, 0, 0, 0, 0, 0, 0, 0, "REPAIR"),
                ignore(0, 0, -3, -5)),

        e(13, "Radio trouble", "The radio crackles and falls silent.",
                6, 30, 12, false,
                c("Inspect with handbook", 14, 0, 0, 0, 0, 0, 0, 0, "TUNING_RADIO"),
                ignore(0, 0, -5, 0)),

        e(14, "Faint transmission", "Someone is trying to contact the shelter.",
                5, 25, 20, false,
                c("Tune the radio", 7, 0, 0, 0, 6, 0, 35, 4, "TUNING_RADIO"),
                ignore(0, 0, -2, 0)),

        e(15, "Stray dog", "A hungry animal waits outside.",
                5, 24, 14, false,
                c("Offer food", 1, 1, 0, 0, 5, 0, 24, 3, "DOOR"),
                ignore(0, 0, 0, 0)),

        e(16, "Stray cat", "A cat peers in through the vent.",
                7, 25, 10, false,
                c("Offer food", 1, 1, 0, 0, 8, 0, 0, 0, "DOOR"),
                ignore(0, 0, 0, 0)),

        e(17, "Neighbour in need", "A neighbour asks for drinking water.",
                6, 24, 18, false,
                c("Share water", 2, 2, 0, 0, 5, 0, 22, 4, "DOOR"),
                ignore(0, 0, -3, 0)),

        e(18, "Nightmares", "The family hardly slept.",
                7, 30, 15, true,
                c("Play cards", 15, 0, 0, 0, 10, 0, 0, 0, "PLAYING_CARDS"),
                ignore(0, 0, -10, 0)),

        e(19, "Outside object", "A strange container appears near the hatch.",
                5, 30, 12, true,
                c("Investigate with mask", 4, 0, 1, 2, 0, 0, 0, 0, "GAS_MASK"),
                ignore(0, 0, 0, 0)),

        e(20, "Wear and tear", "Equipment needs maintenance.",
                5, 30, 14, true,
                c("Inspect the damage", 14, 0, 0, 0, 2, 0, 0, 0, "REPAIR"),
                ignore(0, 0, -2, 0)),

        e(21, "Hostile visitors", "Unfriendly figures demand supplies.",
                10, 26, 14, false,
                c("Defend shelter", 5, 0, 0, 0, -2, 0, 31, 3, "DEFEND"),
                c("Refuse / accept losses", 0, 0, -2, 0, -5, 0, 0, 0, "DOOR")),

        e(22, "Neighbour returns", "The helpful visitor returns with a rescue plan.",
                9, 30, 0, false,
                c("Agree on meeting point", 8, 0, 2, 2, 8, 0, 0, 0, "READING_MAP"),
                ignore(0, 0, -2, 0)),

        e(23, "Late expedition", "A survivor's return is overdue.",
                6, 30, 0, true,
                c("Keep radio on", 7, 0, 0, 0, 2, 0, 0, 0, "TUNING_RADIO"),
                ignore(0, 0, -5, 0)),

        e(24, "Supply delivery", "An old friend left supplies near the door.",
                8, 30, 0, false,
                c("Accept supplies", 0, 0, 3, 2, 6, 0, 0, 0, "DOOR"),
                ignore(0, 0, 0, 0)),

        e(25, "Breaking point", "A survivor is losing hope.",
                10, 30, 0, true,
                c("Talk over a game", 9, 0, 0, 0, 18, 0, 0, 0, "PLAYING_BOARD_GAME"),
                ignore(0, 0, -10, 0)),

        e(26, "Medicine trader", "The merchant has returned with medical supplies.",
                9, 30, 0, false,
                c("Trade food", 1, 2, 0, 0, 2, 0, 0, 0, "TRADE"),
                ignore(0, 0, 0, 0)),

        e(27, "Military broadcast", "A rescue service is broadcasting a call.",
                15, 15, 0, false,
                c("Answer radio", 7, 0, 0, 0, 8, 0, 28, 4, "TUNING_RADIO"),
                ignore(0, 0, -6, 0)),

        e(28, "Location request", "Rescuers ask for a location.",
                18, 30, 0, false,
                c("Consult map", 8, 0, 0, 0, 5, 0, 29, 4, "READING_MAP"),
                ignore(0, 0, -4, 0)),

        e(29, "Identification signal", "The rescue team needs a visible signal.",
                23, 30, 0, false,
                c("Signal with flashlight", 12, 0, 0, 0, 8, 0, 0, 0, "FLASHLIGHT"),
                ignore(0, 0, -6, 0)),

        e(30, "Final evacuation", "The last rescue window is closing.",
                30, 30, 0, false,
                c("Prepare to leave", 0, 0, 0, 0, 5, 0, 0, 0, "CELEBRATING"),
                ignore(0, 0, 0, 0)),

        e(31, "Visitors return",
                "The earlier visitors have returned looking for a trade.",
                13, 30, 0, false,
                c("Offer water", 2, 1, 0, 0, 3, 0, 0, 0, "DOOR"),
                ignore(0, 0, -5, 0)),
        e(32, "Infestation", "The roaches have spread to the pantry.",
                4, 30, 0, true,
                c("Use spray", 11, 1, 0, 0, 2, 0, 0, 0, "USING_BUG_SPRAY"),
                ignore(-3, 0, -5, 0)),
        e(33, "Chewed supplies", "The rats reached the food overnight.",
                5, 30, 0, true,
                c("Salvage a portion", 10, 0, -1, 0, 0, 0, 0, 0, "CATCHING_RAT"),
                ignore(-2, 0, -4, 0)),
        e(34, "Worsening fever", "The fever has not broken.",
                5, 30, 0, true,
                c("Treat patient", 3, 1, 0, 0, 3, 10, 0, 0, "HEALING"),
                ignore(0, 0, -5, -15)),
        e(35, "Relief frequency", "The station we tuned is relaying rescue updates.",
                8, 30, 0, false,
                c("Listen for news", 7, 0, 0, 0, 8, 0, 0, 0, "TUNING_RADIO"),
                ignore(0, 0, 0, 0)),
        e(36, "Best of three", "Ayesha challenges Bakar to an arm wrestling match.",
                2, 29, 12, false,
                c("Clear the table", 0, 0, 0, 0, 6, 0, 0, 0, "ARM_WRESTLING"),
                ignore(0, 0, 0, 0))
    };

    static Event find(int id) {
        int lo = 0;
        int hi = ALL.length - 1;

        while (lo <= hi) {
            int m = (lo + hi) / 2;
            Event e = ALL[m];

            if (e.id() == id) {
                return e;
            }

            if (e.id() < id) {
                lo = m + 1;
            } else {
                hi = m - 1;
            }
        }

        throw new IllegalArgumentException("Unknown event");
    }
}