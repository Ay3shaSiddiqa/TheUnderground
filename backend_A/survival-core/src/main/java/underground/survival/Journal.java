
package underground.survival;

/** LIFO stack, exported newest first. Display never pops history. */
final class Journal {

    private static final class Node {
        String text;
        Node next;

        Node(String text, Node next) {
            this.text = text;
            this.next = next;
        }
    }

    private Node top;
    private int size;

    void push(String s) {
        top = new Node(s, top);
        size++;
    }

    String peek() {
        return top == null ? null : top.text;
    }

    String pop() {
        if (top == null) {
            throw new IllegalStateException("Empty stack");
        }

        String s = top.text;
        top = top.next;
        size--;
        return s;
    }

    String[] view() {
        String[] a = new String[size];
        int i = 0;

        for (Node n = top; n != null; n = n.next) {
            a[i++] = n.text;
        }

        return a;
    }

    void restore(String[] a) {
        top = null;
        size = 0;

        for (int i = a.length - 1; i >= 0; i--) {
            push(a[i]);
        }
    }
}
