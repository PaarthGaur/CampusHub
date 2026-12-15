import assert from 'node:assert/strict';
import test from 'node:test';
import { User } from '../models/User.js';
import { Discussion } from '../models/Discussion.js';
import { Reply } from '../models/Reply.js';
import { DiscussionReport } from '../models/DiscussionReport.js';
import { Subject } from '../models/Subject.js';
import { connectDB } from '../config/db.js';
import {
  createDiscussion,
  getDiscussions,
  getDiscussion,
  updateDiscussion,
  deleteDiscussion,
  toggleVoteDiscussion,
  toggleBookmarkDiscussion,
  getSavedDiscussions,
  reportDiscussion,
  getCommunityStats
} from '../controllers/discussionController.js';
import {
  createReply,
  updateReply,
  deleteReply,
  toggleVoteReply
} from '../controllers/replyController.js';

await connectDB();

test('Discussion Module Full Test Suite', async (t) => {
  const timestamp = Date.now();
  // 1. Create two test users
  const user1 = await User.create({
    name: 'Discussion Student 1',
    email: `disc1-${timestamp}@example.com`,
    password: 'password123',
    department: 'CSE - AI',
    semester: 4
  });

  const user2 = await User.create({
    name: 'Discussion Student 2',
    email: `disc2-${timestamp}@example.com`,
    password: 'password123',
    department: 'CSE - AI',
    semester: 4
  });

  // Get a subject if exists
  const subject = await Subject.findOne();

  let createdDiscussionId;
  let createdReplyId;

  await t.test('1. createDiscussion validation and creation', async () => {
    // Test validation failure: short title
    await new Promise((resolve) => {
      createDiscussion(
        { body: { title: 'Hi', content: 'Short title test' }, user: user1 },
        {},
        (err) => {
          assert.equal(err.statusCode, 400);
          resolve();
        }
      );
    });

    // Test valid creation
    await new Promise((resolve, reject) => {
      createDiscussion(
        {
          body: {
            title: 'Can someone explain 3NF vs BCNF normalization?',
            content: 'I am struggling with candidate keys and functional dependencies in database design.',
            category: 'Academic Doubts',
            subject: subject?._id || null,
            semester: 4,
            tags: ['DBMS', 'Normalization', 'ExamPrep']
          },
          user: user1
        },
        {
          status: (code) => {
            assert.equal(code, 201);
            return {
              json: (res) => {
                assert.equal(res.status, 'success');
                assert.equal(res.data.discussion.title, 'Can someone explain 3NF vs BCNF normalization?');
                assert.equal(String(res.data.discussion.author._id), String(user1._id));
                assert.ok(res.data.discussion.tags.includes('DBMS'));
                createdDiscussionId = res.data.discussion._id;
                resolve();
              }
            };
          }
        },
        reject
      );
    });
  });

  await t.test('2. getDiscussions listing, filtering and search', async () => {
    await new Promise((resolve, reject) => {
      getDiscussions(
        { query: { search: 'BCNF', category: 'Academic Doubts' }, user: user1 },
        {
          status: (code) => {
            assert.equal(code, 200);
            return {
              json: (res) => {
                assert.equal(res.status, 'success');
                assert.ok(res.data.discussions.length >= 1);
                assert.equal(res.data.discussions[0].category, 'Academic Doubts');
                resolve();
              }
            };
          }
        },
        reject
      );
    });
  });

  await t.test('3. toggleVoteDiscussion upvote and persistence', async () => {
    // Upvote by User 2
    await new Promise((resolve, reject) => {
      toggleVoteDiscussion(
        { params: { id: createdDiscussionId }, body: { value: 1 }, user: user2 },
        {
          status: (code) => {
            assert.equal(code, 200);
            return {
              json: (res) => {
                assert.equal(res.data.upvoted, true);
                assert.equal(res.data.voteCount, 1);
                resolve();
              }
            };
          }
        },
        reject
      );
    });

    // Upvote again to toggle off (neutral)
    await new Promise((resolve, reject) => {
      toggleVoteDiscussion(
        { params: { id: createdDiscussionId }, body: { value: 1 }, user: user2 },
        {
          status: (code) => {
            assert.equal(code, 200);
            return {
              json: (res) => {
                assert.equal(res.data.upvoted, false);
                assert.equal(res.data.voteCount, 0);
                resolve();
              }
            };
          }
        },
        reject
      );
    });

    // Re-upvote for subsequent checks
    await toggleVoteDiscussion(
      { params: { id: createdDiscussionId }, body: { value: 1 }, user: user2 },
      { status: () => ({ json: () => {} }) },
      () => {}
    );
  });

  await t.test('4. toggleBookmarkDiscussion and getSavedDiscussions', async () => {
    // Bookmark discussion by User 2
    await new Promise((resolve, reject) => {
      toggleBookmarkDiscussion(
        { params: { id: createdDiscussionId }, user: user2 },
        {
          status: (code) => {
            assert.equal(code, 200);
            return {
              json: (res) => {
                assert.equal(res.bookmarked, true);
                resolve();
              }
            };
          }
        },
        reject
      );
    });

    // Retrieve saved discussions for User 2
    await new Promise((resolve, reject) => {
      getSavedDiscussions(
        { user: user2 },
        {
          status: (code) => {
            assert.equal(code, 200);
            return {
              json: (res) => {
                assert.ok(res.data.discussions.some(d => String(d._id) === String(createdDiscussionId)));
                resolve();
              }
            };
          }
        },
        reject
      );
    });
  });

  await t.test('5. createReply and toggleVoteReply', async () => {
    // User 2 posts reply
    await new Promise((resolve, reject) => {
      createReply(
        {
          params: { id: createdDiscussionId },
          body: { content: 'BCNF is a stricter form of 3NF where every determinant must be a candidate key.' },
          user: user2
        },
        {
          status: (code) => {
            assert.equal(code, 201);
            return {
              json: (res) => {
                assert.equal(res.status, 'success');
                assert.ok(res.data.reply.content.includes('BCNF is a stricter form'));
                createdReplyId = res.data.reply._id;
                resolve();
              }
            };
          }
        },
        reject
      );
    });

    // User 1 upvotes User 2's reply
    await new Promise((resolve, reject) => {
      toggleVoteReply(
        { params: { id: createdDiscussionId, replyId: createdReplyId }, user: user1 },
        {
          status: (code) => {
            assert.equal(code, 200);
            return {
              json: (res) => {
                assert.equal(res.data.upvoted, true);
                assert.equal(res.data.upvoteCount, 1);
                resolve();
              }
            };
          }
        },
        reject
      );
    });
  });

  await t.test('6. getDiscussion detail view and view increment', async () => {
    await new Promise((resolve, reject) => {
      getDiscussion(
        { params: { id: createdDiscussionId } },
        {
          status: (code) => {
            assert.equal(code, 200);
            return {
              json: (res) => {
                assert.equal(res.status, 'success');
                assert.equal(String(res.data.discussion._id), String(createdDiscussionId));
                assert.ok(res.data.discussion.views >= 1);
                assert.equal(res.data.replies.length, 1);
                assert.equal(String(res.data.replies[0]._id), String(createdReplyId));
                resolve();
              }
            };
          }
        },
        reject
      );
    });
  });

  await t.test('7. updateDiscussion authorization check', async () => {
    // User 2 (not author) tries to update -> must fail 403
    await new Promise((resolve) => {
      updateDiscussion(
        { params: { id: createdDiscussionId }, body: { title: 'Hacked Title' }, user: user2 },
        {},
        (err) => {
          assert.equal(err.statusCode, 403);
          resolve();
        }
      );
    });

    // User 1 (author) updates -> must succeed 200
    await new Promise((resolve, reject) => {
      updateDiscussion(
        {
          params: { id: createdDiscussionId },
          body: { title: 'Can someone explain 3NF vs BCNF normalization? [Updated]' },
          user: user1
        },
        {
          status: (code) => {
            assert.equal(code, 200);
            return {
              json: (res) => {
                assert.equal(res.data.discussion.title, 'Can someone explain 3NF vs BCNF normalization? [Updated]');
                resolve();
              }
            };
          }
        },
        reject
      );
    });
  });

  await t.test('8. reportDiscussion functionality and duplicate prevention', async () => {
    // User 2 reports
    await new Promise((resolve, reject) => {
      reportDiscussion(
        { params: { id: createdDiscussionId }, body: { reason: 'Spam', details: 'Testing moderation' }, user: user2 },
        {
          status: (code) => {
            assert.equal(code, 201);
            return { json: () => resolve() };
          }
        },
        reject
      );
    });

    // User 2 reports again -> must report already reported message gracefully
    await new Promise((resolve, reject) => {
      reportDiscussion(
        { params: { id: createdDiscussionId }, body: { reason: 'Spam' }, user: user2 },
        {
          status: (code) => {
            assert.equal(code, 200);
            return { json: () => resolve() };
          }
        },
        reject
      );
    });
  });

  await t.test('9. getCommunityStats insights metadata', async () => {
    await new Promise((resolve, reject) => {
      getCommunityStats(
        {},
        {
          status: (code) => {
            assert.equal(code, 200);
            return {
              json: (res) => {
                assert.equal(res.status, 'success');
                assert.ok(res.data.totalDiscussions >= 1);
                assert.ok(res.data.totalReplies >= 1);
                resolve();
              }
            };
          }
        },
        reject
      );
    });
  });

  await t.test('10. deleteDiscussion and cascade cleanup', async () => {
    // User 1 deletes discussion
    await new Promise((resolve, reject) => {
      deleteDiscussion(
        { params: { id: createdDiscussionId }, user: user1 },
        {
          status: (code) => {
            assert.equal(code, 204);
            return { json: () => resolve() };
          }
        },
        reject
      );
    });

    // Check discussion is gone
    const dCheck = await Discussion.findById(createdDiscussionId);
    assert.equal(dCheck, null);

    // Check replies are removed
    const rCheck = await Reply.find({ discussion: createdDiscussionId });
    assert.equal(rCheck.length, 0);

    // Check reports are cleaned up
    const repCheck = await DiscussionReport.find({ discussion: createdDiscussionId });
    assert.equal(repCheck.length, 0);
  });

  // Cleanup test users
  await User.findByIdAndDelete(user1._id);
  await User.findByIdAndDelete(user2._id);
  const mongoose = (await import('mongoose')).default;
  await mongoose.disconnect();
});
