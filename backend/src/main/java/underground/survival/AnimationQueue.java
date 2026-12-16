
package underground.survival;

/** FIFO recent presentation cues. IDs let the UI consume each cue exactly once. */
final class AnimationQueue {

    private static final class Node {
        SurvivalGame.Animation value;
        Node next;

        Node(SurvivalGame.Animation value) {
            this.value = value;
        }
    }

    private Node front, rear;
    private int size;

    void offer(SurvivalGame.Animation v) {
        Node n = new Node(v);

        if (rear == null) {
            front = n;
        } else {
            rear.next = n;
        }

        rear = n;
        size++;

        if (size > 32) {
            front = front.next;
            size--;
        }
    }

    SurvivalGame.Animation[] view() {
        SurvivalGame.Animation[] a =
                new SurvivalGame.Animation[size];

        int i = 0;

        for (Node n = front; n != null; n = n.next) {
            a[i++] = n.value;
        }

        return a;
    }

    void restore(SurvivalGame.Animation[] a) {
        front = rear = null;
        size = 0;

        for (var v : a) {
            offer(v);
        }
    }
}
