package underground.explore;

import java.util.function.IntFunction;
import java.util.function.Predicate;

/**
 * Custom singly linked list for world entities; traversal is linear.
 */
public final class EntityList<T> implements java.io.Serializable {
    private static final class Node<T> implements java.io.Serializable {
        T value;
        Node<T> next;

        Node(T v) {
            value = v;
        }
    }

    private Node<T> head;
    private Node<T> tail;
    private int size;

    public void add(T v) {
        Node<T> n = new Node<>(v);
        if (tail == null) {
            head = n;
        } else {
            tail.next = n;
        }
        tail = n;
        size++;
    }

    public T find(Predicate<T> test) {
        for (Node<T> n = head; n != null; n = n.next) {
            if (test.test(n.value)) {
                return n.value;
            }
        }
        return null;
    }

    public boolean remove(Predicate<T> test) {
        Node<T> prev = null;
        for (Node<T> n = head; n != null; prev = n, n = n.next) {
            if (test.test(n.value)) {
                if (prev == null) {
                    head = n.next;
                } else {
                    prev.next = n.next;
                }
                if (tail == n) {
                    tail = prev;
                }
                size--;
                return true;
            }
        }
        return false;
    }

    public T[] array(IntFunction<T[]> factory) {
        T[] a = factory.apply(size);
        int i = 0;
        for (Node<T> n = head; n != null; n = n.next) {
            a[i++] = n.value;
        }
        return a;
    }

    public int size() {
        return size;
    }
}