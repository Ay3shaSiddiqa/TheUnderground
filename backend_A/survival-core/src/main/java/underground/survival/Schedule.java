
package underground.survival;

/** Sorted linked list. Equal-day entries remain FIFO. */
final class Schedule {

    record Entry(int day, int eventId) {}

    // -1 is used for an expedition return.

    private static final class Node {
        Entry value;
        Node next;

        Node(Entry value) {
            this.value = value;
        }
    }

    private Node head;
    private int size;

    void add(int day, int id) {
        Node n = new Node(new Entry(day, id));

        if (head == null || day < head.value.day()) {
            n.next = head;
            head = n;
        } else {
            Node p = head;

            while (p.next != null && p.next.value.day() <= day) {
                p = p.next;
            }

            n.next = p.next;
            p.next = n;
        }

        size++;
    }

    Entry pollDue(int day) {
        if (head == null || head.value.day() > day) {
            return null;
        }

        Entry e = head.value;
        head = head.next;
        size--;

        return e;
    }

    Entry[] view() {
        Entry[] a = new Entry[size];
        int i = 0;

        for (Node n = head; n != null; n = n.next) {
            a[i++] = n.value;
        }

        return a;
    }

    void restore(Entry[] a) {
        head = null;
        size = 0;

        for (Entry e : a) {
            add(e.day(), e.eventId());
        }
    }
}
