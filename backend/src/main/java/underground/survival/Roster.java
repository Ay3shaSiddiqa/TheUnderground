
package underground.survival;

/** Singly linked list: only living survivors remain in the active list. */
final class Roster {

    private static final class Node {
        Survivor value;
        Node next;

        Node(Survivor v) {
            value = v;
        }
    }

    private Node head;
    private final Survivor[] archive = new Survivor[4];

    void add(Survivor s) {
        if (s.id < 1 || s.id > 4 || archive[s.id - 1] != null) {
            throw new IllegalArgumentException("Duplicate survivor");
        }

        archive[s.id - 1] = s;

        if (!s.alive) return;

        Node n = new Node(s);

        if (head == null) {
            head = n;
            return;
        }

        Node p = head;

        while (p.next != null) {
            p = p.next;
        }

        p.next = n;
    }

    Survivor find(int id) {
        for (Node p = head; p != null; p = p.next) {
            if (p.value.id == id) {
                return p.value;
            }
        }

        throw new IllegalArgumentException("Survivor unavailable");
    }

    Survivor[] active() {
        int count = 0;

        for (Node p = head; p != null; p = p.next) {
            count++;
        }

        Survivor[] out = new Survivor[count];
        int i = 0;

        for (Node p = head; p != null; p = p.next) {
            out[i++] = p.value;
        }

        return out;
    }

    void removeDead() {
        Node prev = null;
        Node p = head;

        while (p != null) {
            if (!p.value.alive) {
                if (prev == null) {
                    head = p.next;
                } else {
                    prev.next = p.next;
                }
            } else {
                prev = p;
            }

            p = p.next;
        }
    }

    SurvivorView[] views() {
        SurvivorView[] a = new SurvivorView[4];

        for (int i = 0; i < 4; i++) {
            a[i] = archive[i].view();
        }

        return a;
    }
}
