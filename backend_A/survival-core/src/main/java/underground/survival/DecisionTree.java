package underground.survival;

/** Binary choice tree: a root prompt, two outcome leaves. Delays link later trees. */
final class DecisionTree {

    private record Node(EventCatalog.Choice outcome, Node left, Node right) {}

    private final Node root;

    DecisionTree(EventCatalog.Event event) {
        root = new Node(
                null,
                new Node(event.yes(), null, null),
                new Node(event.no(), null, null)
        );
    }

    EventCatalog.Choice choose(int index) {
        return switch (index) {
            case 0 -> root.left().outcome();
            case 1 -> root.right().outcome();
            default -> throw new IllegalArgumentException("Choice must be 0 or 1");
        };
    }
}
