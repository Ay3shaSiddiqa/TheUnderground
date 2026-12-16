
package underground.survival;

/** Circular linked list. Rebuild after roster change; keep next candidate ID in saves. */
final class DutyRing {

    private static final class Node {
        int id;
        Node next;

        Node(int id) {
            this.id = id;
        }
    }

    private Node cursor;

    void rebuild(Survivor[] people, int preferred) {
        cursor = null;
        Node tail = null;
        Node chosen = null;

        for (Survivor s : people) {
            if (!s.alive) continue;

            Node n = new Node(s.id);

            if (cursor == null) {
                cursor = n;
            } else {
                tail.next = n;
            }

            tail = n;

            if (s.id == preferred) {
                chosen = n;
            }
        }

        if (tail != null) {
            tail.next = cursor;

            if (chosen != null) {
                cursor = chosen;
            }
        }
    }

    int nextId() {
        return cursor == null ? 0 : cursor.id;
    }

    int take(Roster roster) {
        if (cursor == null) return 0;

        Node start = cursor;

        do {
            int id = cursor.id;
            cursor = cursor.next;

            Survivor s = roster.find(id);

            if (!s.away) {
                return id;
            }

        } while (cursor != start);

        return 0;
    }
}
